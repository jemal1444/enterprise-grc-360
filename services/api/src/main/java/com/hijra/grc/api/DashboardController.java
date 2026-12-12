package com.hijra.grc.api;
import com.hijra.grc.repo.WorkItemRepository;import org.springframework.web.bind.annotation.*;import java.util.Map;
@RestController @RequestMapping("/dashboard")
public class DashboardController {
 private final WorkItemRepository repo;public DashboardController(WorkItemRepository r){repo=r;}
 @GetMapping("/executive") Map<String,Object> executive(){return Map.of("workItems",repo.count(),"open",repo.countByStatusIgnoreCase("OPEN"),"inProgress",repo.countByStatusIgnoreCase("IN_PROGRESS"),"closed",repo.countByStatusIgnoreCase("CLOSED"));}
}
