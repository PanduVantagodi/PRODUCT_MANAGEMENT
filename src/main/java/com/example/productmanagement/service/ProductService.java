package com.example.productmanagement.service;

import com.example.productmanagement.dto.ProductRequest;
import com.example.productmanagement.entity.Product;
import com.example.productmanagement.repository.ProductRepository;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@Transactional
public class ProductService {

    private final ProductRepository repository;

    // Constructor
    public ProductService(ProductRepository repository) {
        this.repository = repository;
    }

    // Get all products
    @Transactional(readOnly = true)
    public List<Product> getAll() {
        return repository.findAll();
    }

    // Get product by ID
    @Transactional(readOnly = true)
    public Product getById(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));
    }

    // Create new product
    public Product create(ProductRequest request) {

        Product product = new Product();

        apply(product, request);

        return repository.save(product);
    }

    // Update existing product
    public Product update(Integer id, ProductRequest request) {

        Product product = getById(id);

        apply(product, request);

        return repository.save(product);
    }

    // Delete product
    public void delete(Integer id) {

        Product product = getById(id);

        repository.delete(product);
    }

    // Apply request data to product entity
    private void apply(Product product, ProductRequest request) {

        product.setProductName(request.getProductName().trim());

        product.setCategory(request.getCategory().trim());

        product.setPrice(request.getPrice());

        product.setQuantity(request.getQuantity());
    }

    // Search and filter products
    @Transactional(readOnly = true)
    public List<Product> search(
            String keyword,
            String category,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            BigDecimal exactPrice,
            Integer minQuantity) {

        // Validate minimum and maximum price
        if (minPrice != null && maxPrice != null
                && minPrice.compareTo(maxPrice) > 0) {

            throw new IllegalArgumentException(
                    "Minimum price cannot be greater than maximum price."
            );
        }

        // Filter products
        return repository.findAll().stream()

                // Search by product name
                .filter(product ->
                        keyword == null || keyword.isBlank()
                                || product.getProductName()
                                .toLowerCase()
                                .contains(keyword.trim().toLowerCase())
                )

                // Filter by category
                .filter(product ->
                        category == null || category.isBlank()
                                || product.getCategory()
                                .toLowerCase()
                                .contains(category.trim().toLowerCase())
                )

                // Minimum price
                .filter(product ->
                        minPrice == null
                                || product.getPrice().compareTo(minPrice) >= 0
                )

                // Maximum price
                .filter(product ->
                        maxPrice == null
                                || product.getPrice().compareTo(maxPrice) <= 0
                )

                // Exact price
                .filter(product ->
                        exactPrice == null
                                || product.getPrice().compareTo(exactPrice) == 0
                )

                // Minimum quantity
                .filter(product ->
                        minQuantity == null
                                || product.getQuantity() >= minQuantity
                )

                .toList();
    }

    // Get top stock products
    @Transactional(readOnly = true)
    public List<Product> topStock(int limit) {

        if (limit < 1 || limit > 100) {

            throw new IllegalArgumentException(
                    "Top stock limit must be between 1 and 100."
            );
        }

        return repository.findAllByOrderByQuantityDesc(
                PageRequest.of(0, limit)
        );
    }
}