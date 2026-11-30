package com.css.fort;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Entry point. Sits in the root package so component scanning finds everything below it:
 * Entity, Repository, Service, Controller, Config, Dto and Exception.
 */
@SpringBootApplication
public class FortressApplication {

    public static void main(String[] args) {
        SpringApplication.run(FortressApplication.class, args);
    }
}
