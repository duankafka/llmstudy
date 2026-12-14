package com.llmdojo.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

/** 静态资产:storage 目录对外以 /storage/** 提供 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${llmdojo.storage-dir:storage}")
    private String storageDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = Path.of(storageDir).toAbsolutePath().toUri().toString();
        registry.addResourceHandler("/storage/**").addResourceLocations(location);
    }
}
