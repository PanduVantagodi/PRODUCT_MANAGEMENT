# ---- Build Stage ----
FROM maven:3.9.9-eclipse-temurin-17-alpine AS build
WORKDIR /app

# Download dependencies first for better Docker layer caching
COPY pom.xml .
RUN mvn -B dependency:resolve

# Copy source and build the executable Spring Boot JAR
COPY src ./src
RUN mvn -B clean package -DskipTests

# ---- Runtime Stage ----
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Run as a non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=build /app/target/product-management-system-*.jar app.jar
RUN chown appuser:appgroup app.jar

USER appuser

EXPOSE 8080

# Keep JVM heap safely within small container limits (e.g., Render 512MB free tier)
ENTRYPOINT ["sh", "-c", "java -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/urandom -jar app.jar"]
