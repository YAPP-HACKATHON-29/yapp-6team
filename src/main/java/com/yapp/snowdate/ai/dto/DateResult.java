package com.yapp.snowdate.ai.dto;

import java.util.List;

/** 데이트 시뮬레이션 결과. scenes 는 tree, cafe, market, dinner, walk 순서로 정확히 5개. */
public record DateResult(int chemistry, List<Scene> scenes, DateSummary summary) {
    public DateResult {
        scenes = scenes == null ? List.of() : scenes;
    }
}
