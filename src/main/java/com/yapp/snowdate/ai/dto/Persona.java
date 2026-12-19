package com.yapp.snowdate.ai.dto;

import java.util.List;

/**
 * 눈사람의 성격 요약. hidden 에 든 필드명(예: "loveValue")은 AI 프롬프트에 넣지 않고,
 * 남의 눈사람 조회 시 빈 값으로 응답한다.
 */
public record Persona(
        String oneLiner,
        List<String> interests,
        String weekend,
        String talkStyle,
        List<String> likeTopics,
        List<String> avoidTopics,
        String loveValue,
        String notMatch,
        String christmasWish,
        List<String> hidden,
        List<String> piiWarnings
) {
    /** 숨길 수 있는 필드 이름 (hidden 에 들어갈 수 있는 값). */
    public static final List<String> FIELDS = List.of(
            "oneLiner", "interests", "weekend", "talkStyle", "likeTopics",
            "avoidTopics", "loveValue", "notMatch", "christmasWish");

    public Persona {
        oneLiner = nonNull(oneLiner);
        weekend = nonNull(weekend);
        talkStyle = nonNull(talkStyle);
        loveValue = nonNull(loveValue);
        notMatch = nonNull(notMatch);
        christmasWish = nonNull(christmasWish);
        interests = nonNull(interests);
        likeTopics = nonNull(likeTopics);
        avoidTopics = nonNull(avoidTopics);
        hidden = nonNull(hidden);
        piiWarnings = nonNull(piiWarnings);
    }

    public static Persona empty() {
        return new Persona("", null, "", "", null, null, "", "", "", null, null);
    }

    /** hidden 에 든 필드를 빈 값으로 바꾼 사본. AI 프롬프트와 남의 눈사람 조회에 쓴다. */
    public Persona visibleOnly() {
        return new Persona(
                hidden.contains("oneLiner") ? "" : oneLiner,
                hidden.contains("interests") ? List.of() : interests,
                hidden.contains("weekend") ? "" : weekend,
                hidden.contains("talkStyle") ? "" : talkStyle,
                hidden.contains("likeTopics") ? List.of() : likeTopics,
                hidden.contains("avoidTopics") ? List.of() : avoidTopics,
                hidden.contains("loveValue") ? "" : loveValue,
                hidden.contains("notMatch") ? "" : notMatch,
                hidden.contains("christmasWish") ? "" : christmasWish,
                hidden,
                piiWarnings);
    }

    private static String nonNull(String s) {
        return s == null ? "" : s;
    }

    private static List<String> nonNull(List<String> list) {
        return list == null ? List.of() : list;
    }
}
