package com.yapp.snowdate.ai.dto;

import java.util.List;

/** 후보 한 명과 나눈 대화. lines 는 6줄(me/partner 번갈아), chemistry 는 0~100. */
public record CandidateChat(List<ChatLine> lines, int chemistry, String comment) {
    public CandidateChat {
        lines = lines == null ? List.of() : lines;
    }
}
