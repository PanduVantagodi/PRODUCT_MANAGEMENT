package com.example.productmanagement.service;

public class ProductNotFoundException extends RuntimeException {
    public ProductNotFoundException(Integer id) { super("Product with ID " + id + " was not found."); }
}
