package com.novelstudio.common;

import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;

import java.lang.reflect.Method;

import static org.assertj.core.api.Assertions.assertThat;

class ApiResponseBodyAdviceTest {
    private final ApiResponseBodyAdvice advice = new ApiResponseBodyAdvice();

    @Test
    void wrapsPlainBodyInApiResponseEnvelope() {
        Object body = new SamplePayload("payload");
        MethodParameter returnType = sampleReturnType();
        Object result = advice.beforeBodyWrite(
            body,
            returnType,
            null,
            null,
            null,
            null
        );

        assertThat(result).isInstanceOf(ApiResponse.class);
        ApiResponse<?> response = (ApiResponse<?>) result;
        assertThat(response.code()).isEqualTo(0);
        assertThat(response.message()).isEqualTo("OK");
        assertThat(response.data()).isEqualTo(body);
    }

    private record SamplePayload(String value) {
    }

    private static MethodParameter sampleReturnType() {
        try {
            Method method = ApiResponseBodyAdviceTest.class.getDeclaredMethod("sampleEndpoint");
            return new MethodParameter(method, -1);
        } catch (NoSuchMethodException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private SamplePayload sampleEndpoint() {
        return null;
    }
}
