package com.hijra.grc.domain;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="refresh_session")
public class RefreshSession {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,unique=true,length=64) private String tokenHash;
 @ManyToOne(optional=false) @JoinColumn(name="user_id") private AppUser user;
 @Column(nullable=false) private Instant expiresAt;
 private Instant revokedAt;
 protected RefreshSession(){}
 public RefreshSession(String hash,AppUser u,Instant exp){tokenHash=hash;user=u;expiresAt=exp;}
 public String getTokenHash(){return tokenHash;} public AppUser getUser(){return user;}
 public Instant getExpiresAt(){return expiresAt;} public Instant getRevokedAt(){return revokedAt;}
 public void revoke(){revokedAt=Instant.now();}
}
