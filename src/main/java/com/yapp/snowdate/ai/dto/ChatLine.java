package com.yapp.snowdate.ai.dto;

/** 후보와의 대화 한 줄. speaker 는 "me" 또는 "partner". */
public record ChatLine(String speaker, String text) {
}
