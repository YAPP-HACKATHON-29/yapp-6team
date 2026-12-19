package com.yapp.snowdate.ai.dto;

/**
 * 데이트 장면 하나.
 * scene: tree | cafe | market | dinner | walk
 * mood: -2~2, event: "설렘" | "위기" | null, speaker: "a" | "b", line: 40자 이내
 */
public record Scene(String scene, int mood, String event, String speaker, String line) {
}
