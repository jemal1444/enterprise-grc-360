package com.hijra.grc.domain;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="app_user")
public class AppUser {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,unique=true,length=160) private String username;
 @Column(nullable=false,length=255) private String passwordHash;
 @Column(nullable=false) private boolean enabled=true;
 @Column(nullable=false) private boolean locked=false;
 @Column(nullable=false) private Instant createdAt=Instant.now();
 protected AppUser(){}
 public AppUser(String u,String p){username=u;passwordHash=p;}
 public Long getId(){return id;} public String getUsername(){return username;}
 public String getPasswordHash(){return passwordHash;} public boolean isEnabled(){return enabled;}
 public boolean isLocked(){return locked;}
}
