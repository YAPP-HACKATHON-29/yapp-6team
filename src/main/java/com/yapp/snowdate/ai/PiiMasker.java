package com.yapp.snowdate.ai;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/** AI 에 보내기 전에 전화번호·이메일을 지우고, 무엇을 지웠는지 기록한다. */
final class PiiMasker {

    static final String MASK = "[삭제됨]";

    // 010-1234-5678, 01012345678, 02 123 4567, +82 10-1234-5678 등
    private static final Pattern PHONE = Pattern.compile(
            "(?<!\\d)(?:\\+?82[-.\\s]?0?|0)\\d{1,2}[-.\\s]?\\d{3,4}[-.\\s]?\\d{4}(?!\\d)");
    private static final Pattern EMAIL = Pattern.compile(
            "[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+");

    record Result(String text, List<String> warnings) {
    }

    private PiiMasker() {
    }

    static Result mask(String text) {
        if (text == null) {
            return new Result("", List.of());
        }
        List<String> warnings = new ArrayList<>();
        String out = text;
        // 이메일을 먼저 지워야 이메일 속 숫자가 전화번호로 잡히지 않는다
        if (EMAIL.matcher(out).find()) {
            warnings.add("이메일");
            out = EMAIL.matcher(out).replaceAll(MASK);
        }
        if (PHONE.matcher(out).find()) {
            warnings.add("전화번호");
            out = PHONE.matcher(out).replaceAll(MASK);
        }
        return new Result(out, List.copyOf(warnings));
    }
}
