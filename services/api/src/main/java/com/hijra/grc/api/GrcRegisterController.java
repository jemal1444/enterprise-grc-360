package com.hijra.grc.api;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
public class GrcRegisterController {
    private final JdbcTemplate jdbc;
    public GrcRegisterController(JdbcTemplate jdbc){this.jdbc=jdbc;}

    @GetMapping("/risks") public List<Map<String,Object>> risks(){return jdbc.queryForList("select * from risk order by created_at desc");}
    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/risks") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createRisk(@RequestBody Map<String,Object> x){
        required(x,"riskCode","title");
        Long id=jdbc.queryForObject("insert into risk(risk_code,title,category,description,owner,inherent_likelihood,inherent_impact,residual_likelihood,residual_impact,treatment,status) values (?,?,?,?,?,?,?,?,?,?,?) returning id",Long.class,x.get("riskCode"),x.get("title"),x.get("category"),x.get("description"),x.get("owner"),integer(x.get("inherentLikelihood")),integer(x.get("inherentImpact")),integer(x.get("residualLikelihood")),integer(x.get("residualImpact")),x.getOrDefault("treatment","MITIGATE"),x.getOrDefault("status","OPEN"));
        return jdbc.queryForMap("select * from risk where id=?",id);
    }
    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/risks/{id}") public Map<String,Object> updateRisk(@PathVariable long id,@RequestBody Map<String,Object>x){
        exists("risk",id);jdbc.update("update risk set title=coalesce(?,title),description=coalesce(?,description),owner=coalesce(?,owner),residual_likelihood=coalesce(?,residual_likelihood),residual_impact=coalesce(?,residual_impact),treatment=coalesce(?,treatment),status=coalesce(?,status) where id=?",x.get("title"),x.get("description"),x.get("owner"),integer(x.get("residualLikelihood")),integer(x.get("residualImpact")),x.get("treatment"),x.get("status"),id);return jdbc.queryForMap("select * from risk where id=?",id);
    }

    @GetMapping("/controls")
    public List<Map<String,Object>> controls(@RequestParam(required=false) String domain,
                                             @RequestParam(required=false) String domainCode) {
        if (StringUtils.hasText(domainCode)) {
            return jdbc.queryForList("select * from control where coalesce(active, true) = true and domain_code = ? order by control_code", domainCode.trim().toUpperCase(Locale.ROOT));
        }
        return !StringUtils.hasText(domain)
            ? jdbc.queryForList("select * from control where coalesce(active, true) = true order by domain, control_code")
            : jdbc.queryForList("select * from control where coalesce(active, true) = true and (domain = ? or domain_code = ?) order by control_code", domain, domain);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/controls") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createControl(@RequestBody Map<String,Object> x) {
        required(x, "controlCode", "title");
        String domainInput = Objects.toString(x.get("domain"), "").trim();
        String domainCodeInput = Objects.toString(x.get("domainCode"), "").trim().toUpperCase(Locale.ROOT);
        if (!StringUtils.hasText(domainInput) && !StringUtils.hasText(domainCodeInput)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "domain or domainCode is required");
        }

        String controlCode = Objects.toString(x.get("controlCode"), "").trim().toUpperCase(Locale.ROOT);
        String title = Objects.toString(x.get("title"), "").trim();
        Integer duplicate = jdbc.queryForObject(
            "select count(*) from control where upper(trim(control_code)) = ?",
            Integer.class,
            controlCode
        );
        if (duplicate != null && duplicate > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Control code " + controlCode + " already exists");
        }

        List<Map<String, Object>> matchedDomains = StringUtils.hasText(domainCodeInput)
            ? jdbc.queryForList("select code, name, lead_role from grc_control_domain where upper(code) = ?", domainCodeInput)
            : jdbc.queryForList("select code, name, lead_role from grc_control_domain where lower(name) = lower(?)", domainInput);

        String resolvedDomainName = !matchedDomains.isEmpty()
            ? Objects.toString(matchedDomains.get(0).get("name"), domainInput)
            : (StringUtils.hasText(domainInput) ? domainInput : domainCodeInput);
        String resolvedDomainCode = !matchedDomains.isEmpty()
            ? Objects.toString(matchedDomains.get(0).get("code"), domainCodeInput)
            : (StringUtils.hasText(domainCodeInput) ? domainCodeInput : null);
        String defaultLeadRole = !matchedDomains.isEmpty()
            ? Objects.toString(matchedDomains.get(0).get("lead_role"), "Enterprise GRC Manager")
            : "Enterprise GRC Manager";

        String description = x.get("description") != null && StringUtils.hasText(x.get("description").toString())
            ? x.get("description").toString().trim()
            : (x.get("controlObjective") != null && StringUtils.hasText(x.get("controlObjective").toString())
                ? x.get("controlObjective").toString().trim()
                : null);
        String controlObjective = x.get("controlObjective") != null && StringUtils.hasText(x.get("controlObjective").toString())
            ? x.get("controlObjective").toString().trim()
            : (description != null ? description : title);
        String controlType = x.get("controlType") != null && StringUtils.hasText(x.get("controlType").toString())
            ? x.get("controlType").toString().trim()
            : "Preventive";
        String reviewFrequency = x.get("reviewFrequency") != null && StringUtils.hasText(x.get("reviewFrequency").toString())
            ? x.get("reviewFrequency").toString().trim()
            : "Quarterly";
        String evidenceExpectations = x.get("evidenceExpectations") != null && StringUtils.hasText(x.get("evidenceExpectations").toString())
            ? x.get("evidenceExpectations").toString().trim()
            : "Signed control execution log and periodic review evidence.";
        String owner = x.get("owner") != null && StringUtils.hasText(x.get("owner").toString())
            ? x.get("owner").toString().trim()
            : defaultLeadRole;
        String criticality = x.get("criticality") != null && StringUtils.hasText(x.get("criticality").toString())
            ? x.get("criticality").toString().trim().toUpperCase(Locale.ROOT)
            : "MEDIUM";
        Object shariahVal = x.get("shariahRelevant");
        boolean shariahRelevant = shariahVal instanceof Boolean b
            ? b
            : (shariahVal != null && "true".equalsIgnoreCase(shariahVal.toString().trim()));

        Long id = jdbc.queryForObject(
            """
            insert into control (
                control_code, title, domain, domain_code, control_objective,
                control_type, review_frequency, evidence_expectations,
                shariah_relevant, description, owner, criticality, active
            )
            values (?,?,?,?,?,?,?,?,?,?,?,?,true)
            returning id
            """,
            Long.class,
            controlCode,
            title,
            resolvedDomainName,
            resolvedDomainCode,
            controlObjective,
            controlType,
            reviewFrequency,
            evidenceExpectations,
            shariahRelevant,
            description,
            owner,
            criticality
        );
        return jdbc.queryForMap("select * from control where id = ?", id);
    }

    @GetMapping("/findings") public List<Map<String,Object>> findings(@RequestParam(required=false)String status){return status==null?jdbc.queryForList("select * from finding order by created_at desc"):jdbc.queryForList("select * from finding where status=? order by created_at desc",status);}
    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/findings") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createFinding(@RequestBody Map<String,Object>x){required(x,"findingCode","title","severity");Long id=jdbc.queryForObject("insert into finding(finding_code,title,description,severity,root_cause,recommendation,engagement_id,status,owner) values (?,?,?,?,?,?,?,?,?) returning id",Long.class,x.get("findingCode"),x.get("title"),x.get("description"),x.get("severity"),x.get("rootCause"),x.get("recommendation"),longValue(x.get("engagementId")),x.getOrDefault("status","OPEN"),x.get("owner"));return jdbc.queryForMap("select * from finding where id=?",id);}

    @GetMapping("/audit/engagements") public List<Map<String,Object>> engagements(){return jdbc.queryForList("select * from audit_engagement order by start_date desc nulls last");}
    @PreAuthorize("hasAnyRole('GRC_ADMIN','INTERNAL_AUDITOR')")
    @PostMapping("/audit/engagements") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createEngagement(@RequestBody Map<String,Object>x){required(x,"auditCode","title");Long id=jdbc.queryForObject("insert into audit_engagement(audit_code,title,audit_type,scope,lead_auditor,status) values (?,?,?,?,?,?) returning id",Long.class,x.get("auditCode"),x.get("title"),x.get("auditType"),x.get("scope"),x.get("leadAuditor"),x.getOrDefault("status","PLANNED"));return jdbc.queryForMap("select * from audit_engagement where id=?",id);}

    @GetMapping("/obligations") public List<Map<String,Object>> obligations(){return jdbc.queryForList("select * from obligation order by effective_date desc nulls last");}
    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/obligations") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createObligation(@RequestBody Map<String,Object>x){required(x,"title");Long id=jdbc.queryForObject("insert into obligation(reference_code,title,source,owner,status) values (?,?,?,?,?) returning id",Long.class,x.get("referenceCode"),x.get("title"),x.get("source"),x.get("owner"),x.getOrDefault("status","NOT_ASSESSED"));return jdbc.queryForMap("select * from obligation where id=?",id);}

    @GetMapping("/vendors") public List<Map<String,Object>> vendors(){return jdbc.queryForList("select * from vendor order by name");}
    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/vendors") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createVendor(@RequestBody Map<String,Object>x){required(x,"vendorCode","name");Long id=jdbc.queryForObject("insert into vendor(vendor_code,name,service_category,criticality,owner,status) values (?,?,?,?,?,?) returning id",Long.class,x.get("vendorCode"),x.get("name"),x.get("serviceCategory"),x.get("criticality"),x.get("owner"),x.getOrDefault("status","ACTIVE"));return jdbc.queryForMap("select * from vendor where id=?",id);}

    private void exists(String table,long id){Integer n=jdbc.queryForObject("select count(*) from "+table+" where id=?",Integer.class,id);if(n==null||n==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);}
    private static void required(Map<String,Object>x,String...keys){for(String k:keys)if(!StringUtils.hasText(Objects.toString(x.get(k),"")))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,k+" is required");}
    private static Integer integer(Object x){try{return x==null?null:Integer.valueOf(x.toString());}catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Expected integer score");}}
    private static Long longValue(Object x){try{return x==null?null:Long.valueOf(x.toString());}catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Expected numeric ID");}}
}
