package com.yapp.snowdate.ai;

import com.yapp.snowdate.ai.dto.CandidateChat;
import com.yapp.snowdate.ai.dto.DateResult;
import com.yapp.snowdate.ai.dto.DateSummary;
import com.yapp.snowdate.ai.dto.Greetings;
import com.yapp.snowdate.ai.dto.Persona;

/**
 * LLM 호출 진입점. 모든 메서드는 예외를 던지지 않는다.
 * 키가 없거나, 호출이 실패하거나, JSON 파싱이 두 번 실패하면 기본 결과(Fallbacks)를 돌려준다.
 * 시그니처 변경 금지 (date 패키지가 사용).
 */
public interface AiService {

    /** 3번 API: 자기소개 텍스트로 페르소나 생성. */
    Persona createPersona(String profileText);

    /** 6번 API: 내 눈사람과 후보의 짧은 대화(6줄)와 케미. 후보 3명에 대해 동시에 호출된다. */
    CandidateChat chat(Persona me, Persona partner);

    /** 7번 API: 크리스마스 데이트 5장면 시뮬레이션. */
    DateResult simulateDate(Persona a, Persona b);

    /** 9번 API: 데이트 요약의 설렘 포인트를 언급하는 첫인사 초안. */
    Greetings greetings(Persona a, Persona b, DateSummary summary);
}
