package com.yapp.snowdate.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.http.HttpClient;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

/**
 * OpenAI 호환 Chat Completions API 호출. JSON 응답만 요청한다.
 * 환경 변수 LLM_API_KEY, LLM_BASE_URL, LLM_MODEL, LLM_FALLBACK_MODEL 을 읽는다 (yml 수정 불필요).
 * 키만 넣으면 Gemini 로 동작한다. 나머지는 바꿀 때만 넣는다.
 */
@Component
public class LlmClient {

    /** 기본값은 Gemini (OpenAI 호환 주소). OpenAI 를 쓰려면 환경 변수로 바꾼다. */
    static final String DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
    static final String DEFAULT_MODEL = "gemini-3.5-flash-lite";
    static final String DEFAULT_FALLBACK_MODEL = "gemini-flash-lite-latest";

    static final Duration TIMEOUT = Duration.ofSeconds(20);
    static final long RETRY_DELAY_MS = 700;

    private static final Logger log = LoggerFactory.getLogger(LlmClient.class);

    private final String apiKey;
    private final String model;
    private final String retryModel;
    private final RestClient restClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public LlmClient(String apiKey, String baseUrl, String model) {
        this(apiKey, baseUrl, model, "");
    }

    @Autowired
    public LlmClient(
            @Value("${LLM_API_KEY:}") String apiKey,
            @Value("${LLM_BASE_URL:" + DEFAULT_BASE_URL + "}") String baseUrl,
            @Value("${LLM_MODEL:" + DEFAULT_MODEL + "}") String model,
            @Value("${LLM_FALLBACK_MODEL:" + DEFAULT_FALLBACK_MODEL + "}") String fallbackModel) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null || model.isBlank() ? DEFAULT_MODEL : model.trim();
        this.retryModel = fallbackModel == null || fallbackModel.isBlank() ? this.model : fallbackModel.trim();

        String base = baseUrl == null || baseUrl.isBlank() ? DEFAULT_BASE_URL : baseUrl.trim();
        if (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }

        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(TIMEOUT);

        this.restClient = RestClient.builder()
                .baseUrl(base)
                .requestFactory(factory)
                .build();
    }

    public boolean isEnabled() {
        return !apiKey.isEmpty();
    }

    public String model() {
        return model;
    }

    /**
     * 시스템/사용자 프롬프트를 보내고 모델이 준 content 문자열(JSON)을 돌려준다.
     * 실패하면 예외를 던진다 (호출하는 쪽에서 기본 결과로 대체).
     */
    public String complete(String systemPrompt, String userPrompt) {
        try {
            return completeWith(model, systemPrompt, userPrompt);
        } catch (RuntimeException e) {
            if (!isTransient(e)) {
                throw e;
            }
            // 503(과부하)·429(한도)·연결 실패는 잠깐 쉬고 한 번만 다시 부른다. 대체 모델이 있으면 그걸로.
            log.warn("[ai] 일시적 오류, {}ms 후 {} 로 재시도: {}", RETRY_DELAY_MS, retryModel, e.getMessage());
            sleep(RETRY_DELAY_MS);
            return completeWith(retryModel, systemPrompt, userPrompt);
        }
    }

    /** 타임아웃은 재시도하지 않는다 (20초를 또 기다리면 시연이 멈춘 것처럼 보임). */
    static boolean isTransient(Throwable e) {
        if (e instanceof HttpServerErrorException || e instanceof HttpClientErrorException.TooManyRequests) {
            return true;
        }
        if (e instanceof ResourceAccessException) {
            // Spring 이 타임아웃을 감싸는 방식이 버전마다 달라서, 원인 사슬의 타입 이름과 메시지를 모두 본다
            for (Throwable c = e; c != null; c = c.getCause()) {
                String msg = c.getMessage() == null ? "" : c.getMessage().toLowerCase();
                if (c instanceof HttpTimeoutException
                        || c.getClass().getSimpleName().contains("Timeout")
                        || msg.contains("timed out")) {
                    return false;
                }
            }
            return true;
        }
        return false;
    }

    private static void sleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    private String completeWith(String useModel, String systemPrompt, String userPrompt) {
        Map<String, Object> body = Map.of(
                "model", useModel,
                "temperature", 0.9,
                "response_format", Map.of("type", "json_object"),
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)));

        String raw = restClient.post()
                .uri("/chat/completions")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + apiKey)
                .body(body)
                .retrieve()
                .body(String.class);

        try {
            JsonNode content = objectMapper.readTree(raw).path("choices").path(0).path("message").path("content");
            if (!content.isTextual() || content.asText().isBlank()) {
                throw new IllegalStateException("LLM 응답에 content 가 없음");
            }
            return content.asText();
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new IllegalStateException("LLM 응답 파싱 실패", e);
        }
    }
}
