package com.yapp.snowdate.ai.dto;

import java.util.List;

/** 데이트 요약: 설렘 포인트, 위기 포인트, 실제 데이트 팁. */
public record DateSummary(List<String> heart, List<String> crisis, String tip) {
    public DateSummary {
        heart = heart == null ? List.of() : heart;
        crisis = crisis == null ? List.of() : crisis;
    }
}
