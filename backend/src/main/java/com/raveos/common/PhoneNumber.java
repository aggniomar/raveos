package com.raveos.common;

import org.springframework.http.HttpStatus;

public final class PhoneNumber {

    private PhoneNumber() {
    }

    /** One way to write each number, "+212612345678", so the same phone is always recognised. */
    public static String from(String typed) {
        String number = typed.replaceAll("[\\s().-]", "").replaceFirst("^00", "+");
        if (number.matches("0\\d{9}")) {
            number = "+212" + number.substring(1);
        } else if (number.matches("212\\d{9}")) {
            number = "+" + number;
        }
        number = number.replaceFirst("^\\+2120", "+212");
        if (!number.matches("\\+[1-9]\\d{7,14}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This phone number is not valid");
        }
        return number;
    }
}
