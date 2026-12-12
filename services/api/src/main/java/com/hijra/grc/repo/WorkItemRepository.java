package com.hijra.grc.repo;
import com.hijra.grc.domain.WorkItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface WorkItemRepository extends JpaRepository<WorkItem,Long>{
 List<WorkItem> findAllByOrderByCreatedAtDesc();
 List<WorkItem> findByModuleIgnoreCaseOrderByCreatedAtDesc(String module);
 long countByStatusIgnoreCase(String status);
}
