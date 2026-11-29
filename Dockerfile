FROM maven:3.9.6-eclipse-temurin-21
WORKDIR /app
COPY . .
RUN mvn clean package -DskipTests
EXPOSE 8000
CMD ["java", "-cp", "target/classes:target/dependency/*", "Main"]