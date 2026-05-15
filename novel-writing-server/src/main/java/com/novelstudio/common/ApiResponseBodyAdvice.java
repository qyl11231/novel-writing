package com.novelstudio.common;

import org.springframework.core.MethodParameter;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyAdvice;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.util.List;

@RestControllerAdvice
public class ApiResponseBodyAdvice implements ResponseBodyAdvice<Object> {
    @Override
    public boolean supports(
        MethodParameter returnType,
        Class<? extends HttpMessageConverter<?>> converterType
    ) {
        return true;
    }

    @Override
    public Object beforeBodyWrite(
        Object body,
        MethodParameter returnType,
        MediaType selectedContentType,
        Class<? extends HttpMessageConverter<?>> selectedConverterType,
        ServerHttpRequest request,
        ServerHttpResponse response
    ) {
        if (returnType.getParameterType() == Void.TYPE || returnType.getParameterType() == Void.class) {
            return body;
        }

        if (ResponseEntity.class.isAssignableFrom(returnType.getParameterType()) && body == null) {
            return body;
        }

        if (body == null) {
            return ApiResponse.ok(null);
        }

        if (body instanceof ApiResponse<?> || body instanceof ApiErrorResponse || body instanceof String) {
            return body;
        }

        if (body instanceof byte[] || body instanceof StreamingResponseBody) {
            return body;
        }

        if (body instanceof List<?> list) {
            return ApiResponse.ok(list);
        }

        return ApiResponse.ok(body);
    }
}
