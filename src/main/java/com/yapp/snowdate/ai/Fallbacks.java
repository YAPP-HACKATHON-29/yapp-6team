package com.yapp.snowdate.ai;

import com.yapp.snowdate.ai.dto.CandidateChat;
import com.yapp.snowdate.ai.dto.ChatLine;
import com.yapp.snowdate.ai.dto.DateResult;
import com.yapp.snowdate.ai.dto.DateSummary;
import com.yapp.snowdate.ai.dto.Greetings;
import com.yapp.snowdate.ai.dto.Persona;
import com.yapp.snowdate.ai.dto.Scene;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * AI 키가 없거나 호출·파싱이 실패했을 때 돌려주는 기본 결과.
 * 시연이 끊기지 않는 것이 목적이라 예외를 던지지 않는다.
 */
public final class Fallbacks {

    public static final List<String> SCENE_ORDER = List.of("tree", "cafe", "market", "dinner", "walk");

    private Fallbacks() {
    }

    // ---------- 3번 ----------

    public static Persona persona(List<String> piiWarnings) {
        return new Persona(
                "크리스마스를 기다리는 눈사람",
                List.of("겨울", "맛집", "산책"),
                "집에서 쉬다가 가끔 산책",
                "다정하고 차분한 말투",
                List.of("음식", "여행"),
                List.of(),
                "서로를 배려하는 것",
                "약속을 자주 어기는 사람",
                "따뜻한 데서 케이크 먹기",
                List.of(),
                piiWarnings);
    }

    // ---------- 6번 ----------

    public static CandidateChat chat(Persona me, Persona partner) {
        Persona m = safe(me).visibleOnly();
        Persona p = safe(partner).visibleOnly();
        String partnerLike = first(p.interests(), "겨울");
        String myLike = first(m.interests(), "맛집 탐방");
        String wish = p.christmasWish().isBlank() ? "따뜻한 데서 케이크 먹기" : p.christmasWish();

        List<ChatLine> lines = List.of(
                new ChatLine("me", "안녕하세요! 혹시 " + partnerLike + " 좋아하세요?"),
                new ChatLine("partner", "네 완전요! 요즘 제일 빠져 있어요"),
                new ChatLine("me", "저는 요즘 " + myLike + " 생각만 해요"),
                new ChatLine("partner", "오 " + myLike + "! 저도 궁금했어요"),
                new ChatLine("me", "크리스마스엔 뭐 하고 싶으세요?"),
                new ChatLine("partner", wish + "! 같이 하면 좋겠네요"));

        List<String> shared = shared(m, p);
        String comment = shared.isEmpty() ? "서로 궁금한 게 많은 사이" : shared.get(0) + " 얘기로 금방 친해짐";
        return new CandidateChat(lines, chemistry(m, p), comment);
    }

    public static ChatLine chatLine(int index, Persona me, Persona partner) {
        List<ChatLine> lines = chat(me, partner).lines();
        return lines.get(Math.floorMod(index, lines.size()));
    }

    // ---------- 7번 ----------

    public static DateResult date(Persona a, Persona b) {
        List<Scene> scenes = new ArrayList<>();
        for (String name : SCENE_ORDER) {
            scenes.add(scene(name));
        }
        DateSummary summary = new DateSummary(
                List.of("트리 앞에서 같은 목도리 색", "마켓에서 오너먼트 선물"),
                List.of("카페에서 민트초코 논쟁"),
                "첫 데이트는 카페 메뉴를 각자 고르세요");
        return new DateResult(chemistry(safe(a).visibleOnly(), safe(b).visibleOnly()), scenes, summary);
    }

    /** 빠진 장면을 채울 기본 장면. */
    public static Scene scene(String name) {
        return switch (name) {
            case "tree" -> new Scene("tree", 1, "설렘", "b", "어? 목도리 색 같네요");
            case "cafe" -> new Scene("cafe", -1, "위기", "a", "민트초코는 치약 맛인데...");
            case "market" -> new Scene("market", 2, "설렘", "b", "이 오너먼트 당신 닮았어요");
            case "dinner" -> new Scene("dinner", 0, null, "a", "더치페이 할까요?");
            default -> new Scene("walk", 2, "설렘", "b", "다음엔 주인들이 와도 될 것 같아요");
        };
    }

    public static DateSummary summary() {
        return date(null, null).summary();
    }

    // ---------- 9번 ----------

    public static Greetings greetings(DateSummary summary) {
        String heart = summary == null || summary.heart().isEmpty() ? "데이트" : summary.heart().get(0);
        return new Greetings(
                "눈사람들 데이트 얘기 들었어요! " + heart + " 얘기에 저도 설렜어요",
                "안녕하세요! " + heart + " 얘기 듣고 꼭 만나 보고 싶었어요");
    }

    // ---------- 공통 ----------

    /** 공통 관심사·주제가 많을수록 높게, 같은 두 사람이면 항상 같은 값 (55~95). */
    static int chemistry(Persona a, Persona b) {
        int score = 65 + shared(a, b).size() * 8 + Math.floorMod((a.oneLiner() + "|" + b.oneLiner()).hashCode(), 10);
        return Math.max(55, Math.min(95, score));
    }

    private static List<String> shared(Persona a, Persona b) {
        Set<String> mine = new HashSet<>(a.interests());
        mine.addAll(a.likeTopics());
        List<String> result = new ArrayList<>();
        for (String s : concat(b.interests(), b.likeTopics())) {
            if (mine.contains(s) && !result.contains(s)) {
                result.add(s);
            }
        }
        return result;
    }

    private static List<String> concat(List<String> x, List<String> y) {
        List<String> all = new ArrayList<>(x);
        all.addAll(y);
        return all;
    }

    private static String first(List<String> list, String fallback) {
        return list.isEmpty() || list.get(0) == null || list.get(0).isBlank() ? fallback : list.get(0);
    }

    static Persona safe(Persona p) {
        return p == null ? Persona.empty() : p;
    }
}
