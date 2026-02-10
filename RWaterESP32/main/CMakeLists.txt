idf_component_register(
    SRCS "RWater_main.c"
    PRIV_REQUIRES spi_flash nvs_flash esp_driver_gpio
    REQUIRES bt
    INCLUDE_DIRS ""
)
