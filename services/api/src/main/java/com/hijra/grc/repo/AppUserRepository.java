package com.hijra.grc.repo;

import com.hijra.grc.domain.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByUsernameIgnoreCase(String username);

    @Query("select u from AppUser u where lower(trim(u.username)) = lower(trim(:username)) order by case when u.username = :username then 0 else 1 end, u.id asc")
    List<AppUser> findAllByUsernameNormalized(@Param("username") String username);

    @Query(value = "select r.code from app_role r join user_role ur on ur.role_id = r.id where ur.user_id = :userId", nativeQuery = true)
    List<String> findRoleCodesByUserId(@Param("userId") Long userId);
}
