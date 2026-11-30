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
    public ProductService(ProductRepository repository) { this.repository = repository; }

    public List<Product> getAll() { return repository.findAll(); }

    public Product getById(Integer id) {
        return repository.findById(id).orElseThrow(() -> new ProductNotFoundException(id));
    }

    public Product create(ProductRequest request) {
        Product p = new Product();
        apply(p, request);
        return repository.save(p);
    }

    public Product update(Integer id, ProductRequest request) {
        Product p = getById(id);
        apply(p, request);
        return repository.save(p);
    }

    public void delete(Integer id) {
        Product p = getById(id);
        repository.delete(p);
    }

    private void apply(Product p, ProductRequest r) {
        p.setProductName(r.getProductName().trim());
        p.setCategory(r.getCategory().trim());
        p.setPrice(r.getPrice());
        p.setQuantity(r.getQuantity());
    }

    @Transactional(readOnly = true)
    public List<Product> search(String keyword, String category, BigDecimal minPrice,
                                BigDecimal maxPrice, BigDecimal exactPrice, Integer minQuantity) {
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0)
            throw new IllegalArgumentException("Minimum price cannot be greater than maximum price.");

        return repository.findAll().stream()
            .filter(p -> keyword == null || keyword.isBlank() ||
                p.getProductName().toLowerCase().contains(keyword.trim().toLowerCase()))
            .filter(p -> category == null || category.isBlank() ||
                p.getCategory().toLowerCase().contains(category.trim().toLowerCase()))
            .filter(p -> minPrice == null || p.getPrice().compareTo(minPrice) >= 0)
            .filter(p -> maxPrice == null || p.getPrice().compareTo(maxPrice) <= 0)
            .filter(p -> exactPrice == null || p.getPrice().compareTo(exactPrice) == 0)
            .filter(p -> minQuantity == null || p.getQuantity() >= minQuantity)
            .toList();
    }

    public List<Product> topStock(int limit) {
        if (limit < 1 || limit > 100) throw new IllegalArgumentException("Top stock limit must be between 1 and 100.");
        return repository.findTopNByOrderByQuantityDesc(PageRequest.of(0, limit));
    }
}
