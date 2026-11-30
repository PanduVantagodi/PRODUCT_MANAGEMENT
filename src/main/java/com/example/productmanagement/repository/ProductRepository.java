package com.example.productmanagement.repository;

import com.example.productmanagement.entity.Product;
import org.springframework.data.domain.Pageable;\nimport org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import java.math.BigDecimal;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Integer> {
    List<Product> findByPriceGreaterThanEqual(BigDecimal minPrice);
    List<Product> findByPriceLessThanEqual(BigDecimal maxPrice);
    List<Product> findByPrice(BigDecimal price);
    List<Product> findByCategoryIgnoreCase(String category);
    List<Product> findByCategoryContainingIgnoreCase(String category);
    @Query("select p from Product p order by p.quantity desc")
    List<Product> findTopNByOrderByQuantityDesc(Pageable pageable);
}
