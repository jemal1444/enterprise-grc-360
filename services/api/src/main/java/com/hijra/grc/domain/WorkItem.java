package com.hijra.grc.domain;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import java.time.OffsetDateTime;
@Entity @Table(name="work_item")
public class WorkItem {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @NotBlank @Column(nullable=false,length=80) private String module;
 @NotBlank @Column(nullable=false,length=200) private String title;
 @Column(length=4000) private String description;
 @Column(nullable=false,length=30) private String status="OPEN";
 @Column(nullable=false,length=20) private String priority="MEDIUM";
 private String owner; private OffsetDateTime dueDate;
 @Column(nullable=false) private OffsetDateTime createdAt=OffsetDateTime.now();
 protected WorkItem(){}
 public Long getId(){return id;} public String getModule(){return module;} public void setModule(String v){module=v;}
 public String getTitle(){return title;} public void setTitle(String v){title=v;}
 public String getDescription(){return description;} public void setDescription(String v){description=v;}
 public String getStatus(){return status;} public void setStatus(String v){status=v;}
 public String getPriority(){return priority;} public void setPriority(String v){priority=v;}
 public String getOwner(){return owner;} public void setOwner(String v){owner=v;}
 public OffsetDateTime getDueDate(){return dueDate;} public void setDueDate(OffsetDateTime v){dueDate=v;}
 public OffsetDateTime getCreatedAt(){return createdAt;}
}
