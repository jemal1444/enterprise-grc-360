package com.hijra.grc.repo;
import com.hijra.grc.domain.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface AppUserRepository extends JpaRepository<AppUser,Long>{Optional<AppUser> findByUsernameIgnoreCase(String username);}
