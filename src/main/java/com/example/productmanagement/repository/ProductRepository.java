package com.example.productmanagement.repository;

import com.example.productmanagement.entity.Product;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.math.BigDecimal;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Integer> {

    List<Product> findByPriceGreaterThanEqual(BigDecimal minPrice);

    List<Product> findByPriceLessThanEqual(BigDecimal maxPrice);

    List<Product> findByPrice(BigDecimal price);

    List<Product> findByCategoryIgnoreCase(String category);

    List<Product> findByCategoryContainingIgnoreCase(String category);

    // Sort products by quantity in descending order
    List<Product> findAllByOrderByQuantityDesc(Pageable pageable);

}