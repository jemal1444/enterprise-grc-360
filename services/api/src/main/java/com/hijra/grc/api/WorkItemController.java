package com.hijra.grc.api;
import com.hijra.grc.domain.WorkItem;import com.hijra.grc.repo.WorkItemRepository;
import jakarta.validation.Valid;import org.springframework.http.HttpStatus;import org.springframework.security.access.prepost.PreAuthorize;import org.springframework.security.core.Authentication;import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;import java.util.List;import java.util.Map;import java.util.Set;
@RestController @RequestMapping("/work-items")
public class WorkItemController {
 private static final Set<String> AUDIT_MODULES = Set.of("Internal Audit", "NBE Audit");
 private final WorkItemRepository repo;public WorkItemController(WorkItemRepository r){repo=r;}
 @GetMapping List<WorkItem> list(@RequestParam(required=false)String module){return module==null?repo.findAllByOrderByCreatedAtDesc():repo.findByModuleIgnoreCaseOrderByCreatedAtDesc(module);}
 @GetMapping("/{id}") WorkItem get(@PathVariable Long id){return repo.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));}
 @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
 @PostMapping @ResponseStatus(HttpStatus.CREATED) WorkItem create(@Valid @RequestBody WorkItem w, Authentication auth){
  enforceModuleAccess(auth, w.getModule());
  return repo.save(w);
 }
 @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
 @PutMapping("/{id}") WorkItem update(@PathVariable Long id,@Valid @RequestBody WorkItem x, Authentication auth){
  WorkItem w=get(id);
  enforceModuleAccess(auth, w.getModule());
  enforceModuleAccess(auth, x.getModule());
  w.setModule(x.getModule());w.setTitle(x.getTitle());w.setDescription(x.getDescription());w.setStatus(x.getStatus());w.setPriority(x.getPriority());w.setOwner(x.getOwner());w.setDueDate(x.getDueDate());return repo.save(w);
 }
 @GetMapping("/summary") Map<String,Long> summary(){return Map.of("total",repo.count(),"open",repo.countByStatusIgnoreCase("OPEN"),"inProgress",repo.countByStatusIgnoreCase("IN_PROGRESS"),"closed",repo.countByStatusIgnoreCase("CLOSED"));}
 private static void enforceModuleAccess(Authentication auth, String moduleName) {
  boolean isAdmin = auth != null && auth.getAuthorities().stream()
      .anyMatch(a -> "ROLE_GRC_ADMIN".equals(a.getAuthority()));
  if (isAdmin) return;
  if (moduleName == null || AUDIT_MODULES.stream().noneMatch(m -> m.equalsIgnoreCase(moduleName.trim()))) {
   throw new ResponseStatusException(HttpStatus.FORBIDDEN,
       "Internal Auditors may only create or modify Internal Audit and NBE Audit work items");
  }
 }
}
