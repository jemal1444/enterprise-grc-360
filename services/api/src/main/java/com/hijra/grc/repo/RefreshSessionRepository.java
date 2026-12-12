package com.hijra.grc.repo;
import com.hijra.grc.domain.RefreshSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface RefreshSessionRepository extends JpaRepository<RefreshSession,Long>{Optional<RefreshSession> findByTokenHash(String hash);}
