package io.github.khaledx5.notifications.api.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.json.JacksonJsonHttpMessageConverter;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.http.server.ServletServerHttpResponse;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class ProblemInstanceAdviceTest {

    private final ProblemInstanceAdvice advice = new ProblemInstanceAdvice();

    @Test
    void problemWithoutInstanceGetsTheRequestPath() {
        ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.NOT_FOUND);

        write(problem, "/api/v1/notifications/42");

        assertThat(problem.getInstance()).isEqualTo(URI.create("/api/v1/notifications/42"));
    }

    @Test
    void pathKeepsItsEncodingAndLeavesTheQueryOut() {
        ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.NOT_FOUND);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/templates/order%20shipped");
        request.setQueryString("lang=en");

        write(problem, request);

        assertThat(problem.getInstance()).isEqualTo(URI.create("/api/v1/templates/order%20shipped"));
    }

    @Test
    void problemThatNamesItsInstanceKeepsIt() {
        ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.CONFLICT);
        problem.setInstance(URI.create("/api/v1/requests/abc"));

        write(problem, "/api/v1/notifications");

        assertThat(problem.getInstance()).isEqualTo(URI.create("/api/v1/requests/abc"));
    }

    @Test
    void otherBodiesAreReturnedAsTheyAre() {
        assertThat(write(null, "/api/v1/notifications")).isNull();
        assertThat(write("plain text", "/api/v1/notifications")).isEqualTo("plain text");
    }

    private Object write(Object body, String path) {
        return write(body, new MockHttpServletRequest("GET", path));
    }

    private Object write(Object body, MockHttpServletRequest request) {
        return advice.beforeBodyWrite(
                body,
                null,
                MediaType.APPLICATION_PROBLEM_JSON,
                JacksonJsonHttpMessageConverter.class,
                new ServletServerHttpRequest(request),
                new ServletServerHttpResponse(new MockHttpServletResponse()));
    }
}
