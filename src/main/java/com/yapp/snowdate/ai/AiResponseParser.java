package com.yapp.snowdate.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.yapp.snowdate.ai.dto.CandidateChat;
import com.yapp.snowdate.ai.dto.ChatLine;
import com.yapp.snowdate.ai.dto.DateResult;
import com.yapp.snowdate.ai.dto.DateSummary;
import com.yapp.snowdate.ai.dto.Greetings;
import com.yapp.snowdate.ai.dto.Persona;
import com.yapp.snowdate.ai.dto.Scene;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * LLM 이 준 JSON 을 검증·보정해 DTO 로 바꾼다.
 * 고칠 수 없을 만큼 망가진 응답이면 InvalidResponseException 을 던진다 (재시도 후 기본 결과).
 */
final class AiResponseParser {

    static final int SCENE_LINE_MAX = 40;
    static final int CHAT_LINES = 6;

    static class InvalidResponseException extends RuntimeException {
        InvalidResponseException(String message) {
            super(message);
        }
    }

    private AiResponseParser() {
    }

    // ---------- 3번 ----------

    static Persona persona(JsonNode n, List<String> piiWarnings) {
        String oneLiner = text(n.path("oneLiner"), 40);
        List<String> interests = list(n.path("interests"), 5, 20);
        if (oneLiner.isEmpty() || interests.isEmpty()) {
            throw new InvalidResponseException("oneLiner 또는 interests 가 비어 있음");
        }
        return new Persona(
                oneLiner,
                interests,
                text(n.path("weekend"), 60),
                text(n.path("talkStyle"), 60),
                list(n.path("likeTopics"), 5, 20),
                list(n.path("avoidTopics"), 5, 20),
                text(n.path("loveValue"), 60),
                text(n.path("notMatch"), 60),
                text(n.path("christmasWish"), 60),
                List.of(),
                piiWarnings);
    }

    // ---------- 6번 ----------

    static CandidateChat chat(JsonNode n, Persona me, Persona partner) {
        List<String> texts = new ArrayList<>();
        for (JsonNode line : n.path("lines")) {
            String t = text(line.path("text"), 60);
            if (!t.isEmpty()) {
                texts.add(t);
            }
        }
        if (texts.size() < 4) {
            throw new InvalidResponseException("대화 줄이 너무 적음: " + texts.size());
        }

        // 화자는 순서로 강제한다: me, partner 번갈아. 모자라면 기본 대사로 채운다.
        List<ChatLine> lines = new ArrayList<>();
        for (int i = 0; i < CHAT_LINES; i++) {
            String speaker = i % 2 == 0 ? "me" : "partner";
            String t = i < texts.size() ? texts.get(i) : Fallbacks.chatLine(i, me, partner).text();
            lines.add(new ChatLine(speaker, t));
        }

        int chemistry = intOr(n.path("chemistry"), Fallbacks.chemistry(
                Fallbacks.safe(me).visibleOnly(), Fallbacks.safe(partner).visibleOnly()));
        String comment = text(n.path("comment"), 30);
        if (comment.isEmpty()) {
            comment = Fallbacks.chat(me, partner).comment();
        }
        return new CandidateChat(lines, clamp(chemistry, 0, 100), comment);
    }

    // ---------- 7번 ----------

    static DateResult date(JsonNode n, Persona a, Persona b) {
        // 장면 이름으로 찾고, 이름이 이상하면 위치로 짝짓는다
        Map<String, JsonNode> byName = new HashMap<>();
        List<JsonNode> unnamed = new ArrayList<>();
        for (JsonNode s : n.path("scenes")) {
            String name = s.path("scene").asText("").trim().toLowerCase();
            if (Fallbacks.SCENE_ORDER.contains(name) && !byName.containsKey(name)) {
                byName.put(name, s);
            } else {
                unnamed.add(s);
            }
        }

        List<Scene> scenes = new ArrayList<>();
        int valid = 0;
        for (int i = 0; i < Fallbacks.SCENE_ORDER.size(); i++) {
            String name = Fallbacks.SCENE_ORDER.get(i);
            JsonNode s = byName.get(name);
            if (s == null && !unnamed.isEmpty()) {
                s = unnamed.remove(0);
            }
            String line = s == null ? "" : text(s.path("line"), SCENE_LINE_MAX);
            if (line.isEmpty()) {
                scenes.add(Fallbacks.scene(name));
                continue;
            }
            valid++;
            String speaker = s.path("speaker").asText("").trim().toLowerCase();
            if (!speaker.equals("a") && !speaker.equals("b")) {
                speaker = i % 2 == 0 ? "a" : "b";
            }
            scenes.add(new Scene(name, clamp(intOr(s.path("mood"), 0), -2, 2), event(s.path("event")), speaker, line));
        }
        if (valid == 0) {
            throw new InvalidResponseException("쓸 수 있는 장면이 없음");
        }

        int chemistry = intOr(n.path("chemistry"), Fallbacks.chemistry(
                Fallbacks.safe(a).visibleOnly(), Fallbacks.safe(b).visibleOnly()));
        return new DateResult(clamp(chemistry, 0, 100), scenes, summary(n.path("summary"), scenes));
    }

    private static DateSummary summary(JsonNode n, List<Scene> scenes) {
        List<String> heart = list(n.path("heart"), 3, 40);
        List<String> crisis = list(n.path("crisis"), 3, 40);
        // 요약이 비면 장면에서 직접 뽑는다 (장면과 요약이 어긋나지 않도록)
        if (heart.isEmpty()) {
            heart = linesWithEvent(scenes, "설렘");
        }
        if (crisis.isEmpty()) {
            crisis = linesWithEvent(scenes, "위기");
        }
        String tip = text(n.path("tip"), 60);
        if (tip.isEmpty()) {
            tip = Fallbacks.summary().tip();
        }
        return new DateSummary(heart, crisis, tip);
    }

    private static List<String> linesWithEvent(List<Scene> scenes, String event) {
        List<String> result = new ArrayList<>();
        for (Scene s : scenes) {
            if (event.equals(s.event()) && result.size() < 2) {
                result.add(s.line());
            }
        }
        return result;
    }

    private static String event(JsonNode n) {
        String e = n.isTextual() ? n.asText().trim() : "";
        return e.equals("설렘") || e.equals("위기") ? e : null;
    }

    // ---------- 9번 ----------

    static Greetings greetings(JsonNode n, DateSummary summary) {
        String a = text(n.path("a"), 100);
        String b = text(n.path("b"), 100);
        if (a.isEmpty() && b.isEmpty()) {
            throw new InvalidResponseException("첫인사가 비어 있음");
        }
        Greetings fallback = Fallbacks.greetings(summary);
        return new Greetings(a.isEmpty() ? fallback.a() : a, b.isEmpty() ? fallback.b() : b);
    }

    // ---------- 공통 ----------

    /** 문자열이면 다듬고 max 글자로 자른다. 숫자 등은 문자열로, 그 외는 빈 문자열. */
    static String text(JsonNode n, int max) {
        if (n == null || !(n.isTextual() || n.isNumber())) {
            return "";
        }
        return cut(n.asText().strip(), max);
    }

    static String cut(String s, int max) {
        if (s.codePointCount(0, s.length()) <= max) {
            return s;
        }
        return s.substring(0, s.offsetByCodePoints(0, max)).strip();
    }

    private static List<String> list(JsonNode n, int maxItems, int maxLen) {
        List<String> result = new ArrayList<>();
        if (n.isArray()) {
            for (JsonNode item : n) {
                String t = text(item, maxLen);
                if (!t.isEmpty() && !result.contains(t) && result.size() < maxItems) {
                    result.add(t);
                }
            }
        } else if (n.isTextual()) {
            // "귤, 보드게임" 처럼 문자열로 오면 쉼표로 나눈다
            for (String part : n.asText().split("[,，、]")) {
                String t = cut(part.strip(), maxLen);
                if (!t.isEmpty() && !result.contains(t) && result.size() < maxItems) {
                    result.add(t);
                }
            }
        }
        return result;
    }

    private static int intOr(JsonNode n, int fallback) {
        if (n.isNumber()) {
            return (int) Math.round(n.asDouble());
        }
        if (n.isTextual()) {
            try {
                return (int) Math.round(Double.parseDouble(n.asText().trim()));
            } catch (NumberFormatException ignored) {
                return fallback;
            }
        }
        return fallback;
    }

    private static int clamp(int v, int min, int max) {
        return Math.max(min, Math.min(max, v));
    }
}
