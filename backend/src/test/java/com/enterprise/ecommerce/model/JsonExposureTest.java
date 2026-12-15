package com.enterprise.ecommerce.model;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Entities that reach API responses must never carry credentials or private details. */
class JsonExposureTest {

    private final ObjectMapper mapper = new ObjectMapper().registerModule(new JavaTimeModule());

    private User user() {
        return User.builder()
                .id(1L)
                .email("shopper@example.com")
                .password("$2a$10$hash")
                .verificationToken("verify-token")
                .resetPasswordToken("reset-token")
                .enabled(true)
                .build();
    }

    @Test
    void userJson_hidesPasswordAndTokens() throws Exception {
        String json = mapper.writeValueAsString(user());
        assertFalse(json.contains("password"));
        assertFalse(json.contains("$2a$10$hash"));
        assertFalse(json.contains("verify-token"));
        assertFalse(json.contains("reset-token"));
        assertTrue(json.contains("shopper@example.com"));
    }

    @Test
    void reviewJson_showsReviewerNameOnly() throws Exception {
        Customer customer = Customer.builder()
                .id(7L).user(user()).firstName("Asha").lastName("K")
                .phone("555-0100").address("1 Main St").build();
        Review review = Review.builder().id(3L).customer(customer).rating(5).reviewText("Great").build();

        String json = mapper.writeValueAsString(review);
        assertTrue(json.contains("Asha"));
        assertFalse(json.contains("shopper@example.com"));
        assertFalse(json.contains("555-0100"));
        assertFalse(json.contains("1 Main St"));
        assertFalse(json.contains("reset-token"));
    }
}
