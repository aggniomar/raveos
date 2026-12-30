package com.raveos.common;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class WhatsAppTest {

    @Test
    void thereIsNoLinkWithoutANumber() {
        assertThat(new WhatsApp("").link("Bonjour")).isNull();
        assertThat(new WhatsApp("  ").link("Bonjour")).isNull();
    }

    @Test
    void theMessageIsPartOfTheLink() {
        assertThat(new WhatsApp("+212 600-000-000").link("Été & nuit\n1+1"))
                .isEqualTo("https://wa.me/212600000000?text=%C3%89t%C3%A9%20%26%20nuit%0A1%2B1");
    }
}
