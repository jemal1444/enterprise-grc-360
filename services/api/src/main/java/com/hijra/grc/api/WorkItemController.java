package com.hijra.grc.api;
import com.hijra.grc.domain.WorkItem;import com.hijra.grc.repo.WorkItemRepository;
import jakarta.validation.Valid;import org.springframework.http.HttpStatus;import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;import java.util.List;import java.util.Map;
@RestController @RequestMapping("/work-items")
public class WorkItemController {
 private final WorkItemRepository repo;public WorkItemController(WorkItemRepository r){repo=r;}
 @GetMapping List<WorkItem> list(@RequestParam(required=false)String module){return module==null?repo.findAllByOrderByCreatedAtDesc():repo.findByModuleIgnoreCaseOrderByCreatedAtDesc(module);}
 @GetMapping("/{id}") WorkItem get(@PathVariable Long id){return repo.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));}
 @PostMapping @ResponseStatus(HttpStatus.CREATED) WorkItem create(@Valid @RequestBody WorkItem w){return repo.save(w);}
 @PutMapping("/{id}") WorkItem update(@PathVariable Long id,@Valid @RequestBody WorkItem x){WorkItem w=get(id);w.setModule(x.getModule());w.setTitle(x.getTitle());w.setDescription(x.getDescription());w.setStatus(x.getStatus());w.setPriority(x.getPriority());w.setOwner(x.getOwner());w.setDueDate(x.getDueDate());return repo.save(w);}
 @GetMapping("/summary") Map<String,Long> summary(){return Map.of("total",repo.count(),"open",repo.countByStatusIgnoreCase("OPEN"),"inProgress",repo.countByStatusIgnoreCase("IN_PROGRESS"),"closed",repo.countByStatusIgnoreCase("CLOSED"));}
}
