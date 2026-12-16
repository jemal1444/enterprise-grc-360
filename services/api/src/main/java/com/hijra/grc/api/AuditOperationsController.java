package com.hijra.grc.api;

import org.apache.poi.ss.usermodel.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping
public class AuditOperationsController {
    private static final Set<String> AUDIT_EVIDENCE_ENTITIES = Set.of(
        "FINDING", "FOLLOW_UP", "AUDIT_FOLLOW_UP", "ENGAGEMENT", "AUDIT_ENGAGEMENT",
        "WORKING_PAPER", "CHECKLIST", "CHECKLIST_ITEM", "NBE_REQUIREMENT",
        "NBE_FOLLOW_UP", "NBE_SUBMISSION"
    );

    private final JdbcTemplate jdbc;
    private final Path evidenceRoot;
    private final long maxUploadBytes;

    public AuditOperationsController(JdbcTemplate jdbc,
        @Value("${app.storage.evidence-path:./data/evidence}") String evidencePath,
        @Value("${app.storage.max-upload-bytes:10485760}") long maxUploadBytes) {
        this.jdbc = jdbc;
        this.evidenceRoot = Path.of(evidencePath).toAbsolutePath().normalize();
        this.maxUploadBytes = maxUploadBytes;
    }

    public record FollowUpRequest(Long findingId, String actionCode, String actionTitle,
        String actionDescription, String actionOwner, String ownerEmail, LocalDate dueDate,
        String status, String managementResponse, Boolean reminderEnabled) {}

    @GetMapping("/follow-ups")
    public List<Map<String,Object>> followUps(@RequestParam(required=false) String status,
                                               @RequestParam(defaultValue="false") boolean overdue) {
        String columns = "select id,finding_id,action_code,action_title,action_description,action_owner,owner_email,due_date,status,management_response,verification_status,reminder_enabled,created_at,updated_at from audit_follow_up ";
        if (status == null || status.isBlank()) {
            return jdbc.queryForList(columns + "where (not ? or (due_date < current_date and status not in ('CLOSED','VERIFIED'))) order by due_date nulls last,created_at desc", overdue);
        }
        return jdbc.queryForList(columns + "where status=? and (not ? or (due_date < current_date and status not in ('CLOSED','VERIFIED'))) order by due_date nulls last,created_at desc", status, overdue);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/follow-ups")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createFollowUp(@RequestBody FollowUpRequest r) {
        if (!StringUtils.hasText(r.actionTitle()) || !StringUtils.hasText(r.actionOwner()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Action title and owner are required");
        Long id = jdbc.queryForObject("insert into audit_follow_up(finding_id,action_code,action_title,action_description,action_owner,owner_email,due_date,status,management_response,reminder_enabled) values (?,?,?,?,?,?,?,?,?,?) returning id",
            Long.class,r.findingId(),blankToNull(r.actionCode()),r.actionTitle().trim(),r.actionDescription(),r.actionOwner().trim(),blankToNull(r.ownerEmail()),r.dueDate(),defaultValue(r.status(),"OPEN"),r.managementResponse(),r.reminderEnabled()==null?true:r.reminderEnabled());
        return jdbc.queryForMap("select * from audit_follow_up where id=?",id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PatchMapping("/follow-ups/{id}")
    public Map<String,Object> updateFollowUp(@PathVariable long id,@RequestBody Map<String,Object> body) {
        if (jdbc.queryForObject("select count(*) from audit_follow_up where id=?",Integer.class,id)==0)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        jdbc.update("update audit_follow_up set status=coalesce(?,status), management_response=coalesce(?,management_response), action_owner=coalesce(?,action_owner), due_date=coalesce(?,due_date), verification_status=coalesce(?,verification_status), updated_at=now() where id=?",
            body.get("status"),body.get("managementResponse"),body.get("actionOwner"),parseDate(body.get("dueDate")),body.get("verificationStatus"),id);
        if ("VERIFIED".equals(body.get("verificationStatus"))) jdbc.update("update audit_follow_up set verified_by=?,verified_at=now(),status='VERIFIED' where id=?",body.getOrDefault("verifiedBy","auditor"),id);
        return jdbc.queryForMap("select * from audit_follow_up where id=?",id);
    }

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping(value="/checklists/import", consumes="multipart/form-data")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> importChecklist(@RequestPart("file") MultipartFile file,
                                               @RequestParam("name") String name,
                                               @RequestParam(defaultValue="system") String importedBy) throws Exception {
        if (file.isEmpty() || file.getSize()>maxUploadBytes) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Empty file or upload exceeds configured limit");
        String original = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(),"checklist.xlsx"));
        if (!original.toLowerCase(Locale.ROOT).endsWith(".xlsx")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Only .xlsx workbooks are accepted");
        Long templateId=jdbc.queryForObject("insert into checklist_template(name,source_filename,created_by) values (?,?,?) returning id",Long.class,name,original,importedBy);
        int imported=0,rejected=0,rowNum=0;
        try(InputStream in=file.getInputStream(); Workbook wb=WorkbookFactory.create(in)) {
            Sheet sheet=wb.getSheetAt(0); DataFormatter fmt=new DataFormatter();
            for(Row row:sheet) {
                rowNum++; if(rowNum==1) continue;
                String ref=cell(fmt,row,0), question=cell(fmt,row,1), evidence=cell(fmt,row,2), control=cell(fmt,row,3);
                if(!StringUtils.hasText(question)){if(StringUtils.hasText(ref)||StringUtils.hasText(evidence))rejected++;continue;}
                Long controlId=null;
                if(StringUtils.hasText(control)) {
                    try {
                        long candidate=Long.parseLong(control.trim());
                        Integer exists=jdbc.queryForObject("select count(*) from control where id=?",Integer.class,candidate);
                        if(exists!=null && exists>0) controlId=candidate; else rejected++;
                    } catch(NumberFormatException ignored) { rejected++; }
                }
                jdbc.update("insert into checklist_item(template_id,item_ref,question,expected_evidence,control_id,sort_order) values (?,?,?,?,?,?)",templateId,blankToNull(ref),question.trim(),blankToNull(evidence),controlId,rowNum-2);
                imported++;
            }
        }
        Long batchId=jdbc.queryForObject("insert into checklist_import_batch(template_id,original_filename,imported_by,imported_rows,rejected_rows,status) values (?,?,?,?,?,'IMPORTED') returning id",Long.class,templateId,original,importedBy,imported,rejected);
        return Map.of("batchId",batchId,"templateId",templateId,"filename",original,"importedRows",imported,"rejectedRows",rejected,"message","Checklist import completed; review mapping before assigning it to an audit engagement.");
    }

    @GetMapping("/checklists/templates")
    public List<Map<String,Object>> checklistTemplates(){return jdbc.queryForList("select t.id,t.name,t.source_filename,t.created_by,t.created_at,count(i.id) item_count from checklist_template t left join checklist_item i on i.template_id=t.id group by t.id order by t.created_at desc");}

    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping(value="/evidence",consumes="multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> uploadEvidence(@RequestPart("file") MultipartFile file,
        @RequestParam String entityType,@RequestParam long entityId,
        @RequestParam(defaultValue="INTERNAL") String classification,
        @RequestParam(defaultValue="system") String uploadedBy,
        Authentication auth) throws Exception {
        boolean isAdmin = auth != null && auth.getAuthorities().stream()
            .anyMatch(a -> "ROLE_GRC_ADMIN".equals(a.getAuthority()));
        if (!isAdmin && !AUDIT_EVIDENCE_ENTITIES.contains(entityType.trim().toUpperCase(Locale.ROOT))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                "Internal Auditors can only upload evidence for audit or NBE records");
        }
        if(file.isEmpty()||file.getSize()>maxUploadBytes)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Empty file or upload exceeds configured limit");
        String original=StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(),"evidence.bin"));
        if(original.contains("..")||original.contains("/")||original.contains("\\"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid filename");
        Files.createDirectories(evidenceRoot);
        byte[] bytes=file.getBytes(); String hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        String stored=UUID.randomUUID()+".bin"; Path destination=evidenceRoot.resolve(stored).normalize();
        if(!destination.startsWith(evidenceRoot))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid storage path");
        Files.write(destination,bytes);
        Long id=jdbc.queryForObject("insert into evidence_object(entity_type,entity_id,original_filename,stored_filename,content_type,byte_size,sha256,classification,uploaded_by) values (?,?,?,?,?,?,?,?,?) returning id",Long.class,entityType,entityId,original,stored,file.getContentType(),file.getSize(),hash,classification,uploadedBy);
        return Map.of("id",id,"filename",original,"size",file.getSize(),"sha256",hash,"classification",classification);
    }

    @GetMapping("/evidence")
    public List<Map<String,Object>> evidence(@RequestParam String entityType,@RequestParam long entityId){
        return jdbc.queryForList("select id,entity_type,entity_id,original_filename,content_type,byte_size,sha256,classification,uploaded_by,uploaded_at from evidence_object where entity_type=? and entity_id=? order by uploaded_at desc",entityType,entityId);
    }

    @GetMapping("/evidence/{id}/download")
    public ResponseEntity<Resource> downloadEvidence(@PathVariable long id) throws Exception {
        Map<String,Object> row=jdbc.queryForMap("select stored_filename,original_filename from evidence_object where id=?",id);
        Path file=evidenceRoot.resolve(row.get("stored_filename").toString()).normalize();
        if(!file.startsWith(evidenceRoot)||!Files.isRegularFile(file))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        String filename=row.get("original_filename").toString().replaceAll("[\\r\\n\\\"]","_");
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_OCTET_STREAM)
            .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\""+filename+"\"")
            .body(new FileSystemResource(file));
    }

    @GetMapping("/audit/dashboard")
    public Map<String,Object> auditDashboard(){
        Map<String,Object> plans=jdbc.queryForMap("select count(*) filter(where status not in ('CLOSED','CANCELLED')) active_engagements from audit_engagement");
        Map<String,Object> findings=jdbc.queryForMap("select count(*) total,count(*) filter(where status not in ('CLOSED','VERIFIED')) open,count(*) filter(where upper(severity) in ('CRITICAL','HIGH') and status not in ('CLOSED','VERIFIED')) priority from finding");
        Map<String,Object> actions=jdbc.queryForMap("select count(*) total,count(*) filter(where status not in ('CLOSED','VERIFIED')) open,count(*) filter(where due_date<current_date and status not in ('CLOSED','VERIFIED')) overdue from audit_follow_up");
        return Map.of("activeEngagements",plans.get("active_engagements"),"findings",findings,"followUps",actions);
    }

    @GetMapping("/risks/heatmap")
    public List<Map<String,Object>> riskHeatmap(){
        return jdbc.queryForList("select inherent_likelihood likelihood,inherent_impact impact,count(*) risk_count from risk where inherent_likelihood between 1 and 5 and inherent_impact between 1 and 5 group by inherent_likelihood,inherent_impact order by inherent_likelihood,inherent_impact");
    }

    @GetMapping("/infrastructure/domains")
    public List<Map<String,Object>> infrastructureDomains(){
        return jdbc.queryForList("select d.id,d.code,d.name,d.description,count(c.id) control_count from infrastructure_domain d left join infrastructure_control c on c.domain_id=d.id group by d.id order by d.id");
    }

    @GetMapping("/infrastructure/assessments/{id}/summary")
    public Map<String,Object> infrastructureSummary(@PathVariable long id){
        return jdbc.queryForMap("select a.id,a.name,a.status,count(r.id) filter(where r.id is not null) total_controls,count(r.id) filter(where r.answer is not null) completed, count(r.id) filter(where upper(coalesce(r.answer,'')) in ('NO','NON_COMPLIANT','FAIL')) gaps, count(r.id) filter(where upper(coalesce(r.answer,''))='YES') compliant from infrastructure_assessment a left join infrastructure_response r on r.assessment_id=a.id where a.id=? group by a.id",id);
    }

    private static String cell(DataFormatter f,Row r,int i){Cell c=r.getCell(i,Row.MissingCellPolicy.RETURN_BLANK_AS_NULL);return c==null?"":f.formatCellValue(c).trim();}
    private static String blankToNull(String v){return StringUtils.hasText(v)?v.trim():null;}
    private static String defaultValue(String v,String d){return StringUtils.hasText(v)?v:d;}
    private static LocalDate parseDate(Object v){try{return v==null?null:LocalDate.parse(v.toString());}catch(Exception e){return null;}}
}
