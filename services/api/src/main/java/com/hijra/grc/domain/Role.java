package com.hijra.grc.domain;
import jakarta.persistence.*;
@Entity @Table(name="app_role")
public class Role {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,unique=true,length=60) private String code;
 protected Role(){} public String getCode(){return code;}
}
