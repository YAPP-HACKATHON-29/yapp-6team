package com.yapp.snowdate.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.yapp.snowdate.ai.dto.CandidateChat;
import com.yapp.snowdate.ai.dto.DateResult;
import com.yapp.snowdate.ai.dto.DateSummary;
import com.yapp.snowdate.ai.dto.Greetings;
import com.yapp.snowdate.ai.dto.Persona;
import java.util.function.Function;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * AiService 구현. 예외를 던지지 않는다.
 * - 키가 없으면 바로 기본 결과
 * - HTTP 호출이 실패(타임아웃 포함)하면 바로 기본 결과 (재시도하면 시연이 너무 길어짐)
 * - JSON 파싱·검증이 실패하면 한 번 더 호출, 두 번 다 실패하면 기본 결과
 */
@Service
public class LlmAiService implements AiService {

    private static final Logger log = LoggerFactory.getLogger(LlmAiService.class);
    private static final int MAX_ATTEMPTS = 2;

    private final LlmClient llm;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public LlmAiService(LlmClient llm) {
        this.llm = llm;
    }

    @Override
    public Persona createPersona(String profileText) {
        PiiMasker.Result masked = PiiMasker.mask(profileText);
        return run("createPersona",
                Prompts.PERSONA_SYSTEM,
                () -> Prompts.personaUser(masked.text()),
                json -> AiResponseParser.persona(json, masked.warnings()),
                () -> Fallbacks.persona(masked.warnings()));
    }

    @Override
    public CandidateChat chat(Persona me, Persona partner) {
        Persona m = Fallbacks.safe(me);
        Persona p = Fallbacks.safe(partner);
        return run("chat",
                Prompts.CHAT_SYSTEM,
                () -> Prompts.chatUser(m, p),
                json -> AiResponseParser.chat(json, m, p),
                () -> Fallbacks.chat(m, p));
    }

    @Override
    public DateResult simulateDate(Persona a, Persona b) {
        Persona pa = Fallbacks.safe(a);
        Persona pb = Fallbacks.safe(b);
        return run("simulateDate",
                Prompts.DATE_SYSTEM,
                () -> Prompts.dateUser(pa, pb),
                json -> AiResponseParser.date(json, pa, pb),
                () -> Fallbacks.date(pa, pb));
    }

    @Override
    public Greetings greetings(Persona a, Persona b, DateSummary summary) {
        Persona pa = Fallbacks.safe(a);
        Persona pb = Fallbacks.safe(b);
        DateSummary s = summary == null ? Fallbacks.summary() : summary;
        return run("greetings",
                Prompts.GREETINGS_SYSTEM,
                () -> Prompts.greetingsUser(pa, pb, s),
                json -> AiResponseParser.greetings(json, s),
                () -> Fallbacks.greetings(s));
    }

    private <T> T run(String name, String systemPrompt, Supplier<String> userPrompt,
                      Function<JsonNode, T> parser, Supplier<T> fallback) {
        if (!llm.isEnabled()) {
            log.info("[ai] {}: LLM_API_KEY 없음, 기본 결과 사용", name);
            return fallback.get();
        }
        try {
            String user = userPrompt.get();
            for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
                long start = System.currentTimeMillis();
                String content;
                try {
                    content = llm.complete(systemPrompt, user);
                } catch (Exception e) {
                    log.warn("[ai] {}: 호출 실패 ({}ms), 기본 결과 사용: {}",
                            name, System.currentTimeMillis() - start, e.toString());
                    return fallback.get();
                }
                try {
                    T result = parser.apply(readJson(content));
                    log.info("[ai] {}: 성공 ({}ms, {}번째 시도)", name, System.currentTimeMillis() - start, attempt);
                    return result;
                } catch (Exception e) {
                    log.warn("[ai] {}: 응답 파싱 실패 ({}번째 시도): {}", name, attempt, e.getMessage());
                }
            }
        } catch (Exception e) {
            log.warn("[ai] {}: 예상치 못한 오류, 기본 결과 사용", name, e);
        }
        return fallback.get();
    }

    /** 코드 블록이나 앞뒤 설명이 섞여 와도 첫 { 부터 마지막 } 까지를 JSON 으로 읽는다. */
    private JsonNode readJson(String content) throws Exception {
        int from = content.indexOf('{');
        int to = content.lastIndexOf('}');
        if (from < 0 || to <= from) {
            throw new AiResponseParser.InvalidResponseException("JSON 객체가 없음");
        }
        JsonNode node = objectMapper.readTree(content.substring(from, to + 1));
        if (!node.isObject()) {
            throw new AiResponseParser.InvalidResponseException("JSON 객체가 아님");
        }
        return node;
    }
}
