package com.hijra.grc.api;

import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.*;

@RestController
public class GrcModulesController {

    private static final Set<String> ALLOWED_TABLES = Set.of(
        "policy_record",
        "governance_resolution",
        "shariah_ruling",
        "ifb_product",
        "purification_ledger",
        "change_request",
        "incident",
        "indicator",
        "privacy_processing",
        "program_initiative",
        "infrastructure_assessment",
        "infrastructure_response"
    );

    private final JdbcTemplate jdbc;

    public GrcModulesController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // 1. Governance: Policies & Procedures Lifecycle
    @GetMapping("/policies")
    public List<Map<String, Object>> policies() {
        return jdbc.queryForList("select * from policy_record order by updated_at desc, id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/policies")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createPolicy(@RequestBody Map<String, Object> x) {
        required(x, "policyCode", "title");
        String code = upper(x.get("policyCode"));
        ensureUnique("policy_record", "policy_code", code);
        Long id = jdbc.queryForObject(
            """
            insert into policy_record(policy_code, title, version, owner, status, effective_date, review_date, category, shariah_reviewed, acknowledgement_pct, summary, updated_at)
            values (?,?,?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("title")),
            strOrDefault(x.get("version"), "v1.0"),
            x.get("owner"),
            upperOrDefault(x.get("status"), "DRAFT"),
            parseDate(x.get("effectiveDate")),
            parseDate(x.get("reviewDate")),
            strOrDefault(x.get("category"), "Governance & Risk"),
            boolOrDefault(x.get("shariahReviewed"), false),
            intOrDefault(x.get("acknowledgementPct"), 0),
            x.get("summary")
        );
        return jdbc.queryForMap("select * from policy_record where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/policies/{id}")
    public Map<String, Object> updatePolicy(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("policy_record", id);
        jdbc.update(
            """
            update policy_record set
              title = coalesce(?, title),
              version = coalesce(?, version),
              owner = coalesce(?, owner),
              status = coalesce(?, status),
              effective_date = coalesce(?, effective_date),
              review_date = coalesce(?, review_date),
              category = coalesce(?, category),
              shariah_reviewed = coalesce(?, shariah_reviewed),
              acknowledgement_pct = coalesce(?, acknowledgement_pct),
              summary = coalesce(?, summary),
              updated_at = now()
            where id = ?
            """,
            x.get("title"),
            x.get("version"),
            x.get("owner"),
            upperNullable(x.get("status")),
            parseDate(x.get("effectiveDate")),
            parseDate(x.get("reviewDate")),
            x.get("category"),
            x.get("shariahReviewed") instanceof Boolean b ? b : null,
            intOrNull(x.get("acknowledgementPct")),
            x.get("summary"),
            id
        );
        return jdbc.queryForMap("select * from policy_record where id=?", id);
    }

    // 2. Governance: Board & Committee Resolutions
    @GetMapping("/governance/resolutions")
    public List<Map<String, Object>> resolutions() {
        return jdbc.queryForList("select * from governance_resolution order by meeting_date desc nulls last, id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/governance/resolutions")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createResolution(@RequestBody Map<String, Object> x) {
        required(x, "resolutionCode", "committeeName", "title", "owner");
        String code = upper(x.get("resolutionCode"));
        ensureUnique("governance_resolution", "resolution_code", code);
        Long id = jdbc.queryForObject(
            """
            insert into governance_resolution(resolution_code, committee_name, meeting_date, title, owner, due_date, status, decision_summary, updated_at)
            values (?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("committeeName")),
            parseDate(x.get("meetingDate")),
            str(x.get("title")),
            str(x.get("owner")),
            parseDate(x.get("dueDate")),
            upperOrDefault(x.get("status"), "OPEN"),
            x.get("decisionSummary")
        );
        return jdbc.queryForMap("select * from governance_resolution where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/governance/resolutions/{id}")
    public Map<String, Object> updateResolution(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("governance_resolution", id);
        jdbc.update(
            """
            update governance_resolution set
              committee_name = coalesce(?, committee_name),
              meeting_date = coalesce(?, meeting_date),
              title = coalesce(?, title),
              owner = coalesce(?, owner),
              due_date = coalesce(?, due_date),
              status = coalesce(?, status),
              decision_summary = coalesce(?, decision_summary),
              updated_at = now()
            where id = ?
            """,
            x.get("committeeName"),
            parseDate(x.get("meetingDate")),
            x.get("title"),
            x.get("owner"),
            parseDate(x.get("dueDate")),
            upperNullable(x.get("status")),
            x.get("decisionSummary"),
            id
        );
        return jdbc.queryForMap("select * from governance_resolution where id=?", id);
    }

    // 3. Shariah Governance: SSB Fatwas & Rulings
    @GetMapping("/shariah/rulings")
    public List<Map<String, Object>> rulings() {
        return jdbc.queryForList("select * from shariah_ruling order by effective_date desc nulls last, id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/shariah/rulings")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createRuling(@RequestBody Map<String, Object> x) {
        required(x, "rulingCode", "title", "contractType", "ssbScholarChair");
        String code = upper(x.get("rulingCode"));
        ensureUnique("shariah_ruling", "ruling_code", code);
        Long id = jdbc.queryForObject(
            """
            insert into shariah_ruling(ruling_code, title, product_code, contract_type, ssb_scholar_chair, aaoifi_ref, nbe_ref, effective_date, status, ruling_summary, updated_at)
            values (?,?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("title")),
            x.get("productCode"),
            str(x.get("contractType")),
            str(x.get("ssbScholarChair")),
            x.get("aaoifiRef"),
            x.get("nbeRef"),
            parseDate(x.get("effectiveDate")),
            upperOrDefault(x.get("status"), "PENDING_SSB"),
            x.get("rulingSummary")
        );
        return jdbc.queryForMap("select * from shariah_ruling where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/shariah/rulings/{id}")
    public Map<String, Object> updateRuling(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("shariah_ruling", id);
        jdbc.update(
            """
            update shariah_ruling set
              title = coalesce(?, title),
              product_code = coalesce(?, product_code),
              contract_type = coalesce(?, contract_type),
              ssb_scholar_chair = coalesce(?, ssb_scholar_chair),
              aaoifi_ref = coalesce(?, aaoifi_ref),
              nbe_ref = coalesce(?, nbe_ref),
              effective_date = coalesce(?, effective_date),
              status = coalesce(?, status),
              ruling_summary = coalesce(?, ruling_summary),
              updated_at = now()
            where id = ?
            """,
            x.get("title"),
            x.get("productCode"),
            x.get("contractType"),
            x.get("ssbScholarChair"),
            x.get("aaoifiRef"),
            x.get("nbeRef"),
            parseDate(x.get("effectiveDate")),
            upperNullable(x.get("status")),
            x.get("rulingSummary"),
            id
        );
        return jdbc.queryForMap("select * from shariah_ruling where id=?", id);
    }

    // 4. Shariah Governance: IFB Products Register (SNC-01 mandatory Fatwa gate)
    @GetMapping("/shariah/products")
    public List<Map<String, Object>> products() {
        return jdbc.queryForList("select * from ifb_product order by id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/shariah/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createProduct(@RequestBody Map<String, Object> x) {
        required(x, "productCode", "name", "contractType");
        String code = upper(x.get("productCode"));
        ensureUnique("ifb_product", "product_code", code);
        String status = upperOrDefault(x.get("status"), "PENDING_APPROVAL");
        String rulingCode = x.get("rulingCode") != null ? str(x.get("rulingCode")) : null;
        if ("ACTIVE".equals(status) && !StringUtils.hasText(rulingCode)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "SNC-01 Gate: Active IFB products require a linked SSB Fatwa rulingCode");
        }
        Long id = jdbc.queryForObject(
            """
            insert into ifb_product(product_code, name, contract_type, ruling_code, cbs_ledger_code, profit_sharing_ratio, per_irr_reserve_policy, security_cleared, status, owner, updated_at)
            values (?,?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("name")),
            str(x.get("contractType")),
            rulingCode,
            x.get("cbsLedgerCode"),
            x.get("profitSharingRatio"),
            x.get("perIrrReservePolicy"),
            boolOrDefault(x.get("securityCleared"), false),
            status,
            x.get("owner")
        );
        return jdbc.queryForMap("select * from ifb_product where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/shariah/products/{id}")
    public Map<String, Object> updateProduct(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("ifb_product", id);
        Map<String, Object> prev = jdbc.queryForMap("select * from ifb_product where id=?", id);
        String nextStatus = x.get("status") != null ? upper(x.get("status")) : Objects.toString(prev.get("status"), "PENDING_APPROVAL");
        String nextRuling = x.get("rulingCode") != null ? str(x.get("rulingCode")) : Objects.toString(prev.get("ruling_code"), "");
        if ("ACTIVE".equals(nextStatus) && !StringUtils.hasText(nextRuling)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "SNC-01 Gate: Cannot activate IFB product without an issued SSB Fatwa");
        }
        jdbc.update(
            """
            update ifb_product set
              name = coalesce(?, name),
              contract_type = coalesce(?, contract_type),
              ruling_code = coalesce(?, ruling_code),
              cbs_ledger_code = coalesce(?, cbs_ledger_code),
              profit_sharing_ratio = coalesce(?, profit_sharing_ratio),
              per_irr_reserve_policy = coalesce(?, per_irr_reserve_policy),
              security_cleared = coalesce(?, security_cleared),
              status = coalesce(?, status),
              owner = coalesce(?, owner),
              updated_at = now()
            where id = ?
            """,
            x.get("name"),
            x.get("contractType"),
            x.get("rulingCode"),
            x.get("cbsLedgerCode"),
            x.get("profitSharingRatio"),
            x.get("perIrrReservePolicy"),
            x.get("securityCleared") instanceof Boolean b ? b : null,
            upperNullable(x.get("status")),
            x.get("owner"),
            id
        );
        return jdbc.queryForMap("select * from ifb_product where id=?", id);
    }

    // 5. Shariah Governance: Charity Purification Ledger (SNC-02)
    @GetMapping("/shariah/purification")
    public List<Map<String, Object>> purification() {
        return jdbc.queryForList("select * from purification_ledger order by recorded_date desc nulls last, id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/shariah/purification")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createPurification(@RequestBody Map<String, Object> x) {
        required(x, "entryCode", "sourceType", "charityAccount");
        String code = upper(x.get("entryCode"));
        ensureUnique("purification_ledger", "entry_code", code);
        Long id = jdbc.queryForObject(
            """
            insert into purification_ledger(entry_code, source_type, product_code, amount_etb, currency, charity_account, disbursement_status, ssb_approval_ref, recorded_date, notes, updated_at)
            values (?,?,?,?,?,?,?,?,coalesce(?, current_date),?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("sourceType")),
            x.get("productCode"),
            decimalOrZero(x.get("amountEtb")),
            strOrDefault(x.get("currency"), "ETB"),
            str(x.get("charityAccount")),
            upperOrDefault(x.get("disbursementStatus"), "ISOLATED"),
            x.get("ssbApprovalRef"),
            parseDate(x.get("recordedDate")),
            x.get("notes")
        );
        return jdbc.queryForMap("select * from purification_ledger where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/shariah/purification/{id}")
    public Map<String, Object> updatePurification(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("purification_ledger", id);
        jdbc.update(
            """
            update purification_ledger set
              source_type = coalesce(?, source_type),
              product_code = coalesce(?, product_code),
              amount_etb = coalesce(?, amount_etb),
              charity_account = coalesce(?, charity_account),
              disbursement_status = coalesce(?, disbursement_status),
              ssb_approval_ref = coalesce(?, ssb_approval_ref),
              notes = coalesce(?, notes),
              updated_at = now()
            where id = ?
            """,
            x.get("sourceType"),
            x.get("productCode"),
            decimalOrNull(x.get("amountEtb")),
            x.get("charityAccount"),
            upperNullable(x.get("disbursementStatus")),
            x.get("ssbApprovalRef"),
            x.get("notes"),
            id
        );
        return jdbc.queryForMap("select * from purification_ledger where id=?", id);
    }

    // 6. Cybersecurity & IT Change Clearance (ITG-01 / ITG-02 CAB Register)
    @GetMapping("/changes")
    public List<Map<String, Object>> changes() {
        return jdbc.queryForList("select * from change_request order by target_date desc nulls last, id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/changes")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createChange(@RequestBody Map<String, Object> x) {
        required(x, "rfcCode", "title");
        String code = upper(x.get("rfcCode"));
        ensureUnique("change_request", "rfc_code", code);
        boolean shariahReq = boolOrDefault(x.get("shariahImpactRequired"), false);
        Long id = jdbc.queryForObject(
            """
            insert into change_request(rfc_code, title, change_type, system_tier, risk_score, security_clearance, shariah_impact_required, shariah_clearance, cab_status, owner, target_date, rollback_plan, pir_notes, updated_at)
            values (?,?,?,?,?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("title")),
            upperOrDefault(x.get("changeType"), "NORMAL"),
            strOrDefault(x.get("systemTier"), "IFB Core Banking"),
            intOrDefault(x.get("riskScore"), 10),
            upperOrDefault(x.get("securityClearance"), "PENDING"),
            shariahReq,
            upperOrDefault(x.get("shariahClearance"), shariahReq ? "PENDING" : "NOT_REQUIRED"),
            upperOrDefault(x.get("cabStatus"), "CAB_REVIEW"),
            x.get("owner"),
            parseDate(x.get("targetDate")),
            x.get("rollbackPlan"),
            x.get("pirNotes")
        );
        return jdbc.queryForMap("select * from change_request where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/changes/{id}")
    public Map<String, Object> updateChange(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("change_request", id);
        jdbc.update(
            """
            update change_request set
              title = coalesce(?, title),
              change_type = coalesce(?, change_type),
              system_tier = coalesce(?, system_tier),
              risk_score = coalesce(?, risk_score),
              security_clearance = coalesce(?, security_clearance),
              shariah_impact_required = coalesce(?, shariah_impact_required),
              shariah_clearance = coalesce(?, shariah_clearance),
              cab_status = coalesce(?, cab_status),
              owner = coalesce(?, owner),
              target_date = coalesce(?, target_date),
              rollback_plan = coalesce(?, rollback_plan),
              pir_notes = coalesce(?, pir_notes),
              updated_at = now()
            where id = ?
            """,
            x.get("title"),
            upperNullable(x.get("changeType")),
            x.get("systemTier"),
            intOrNull(x.get("riskScore")),
            upperNullable(x.get("securityClearance")),
            x.get("shariahImpactRequired") instanceof Boolean b ? b : null,
            upperNullable(x.get("shariahClearance")),
            upperNullable(x.get("cabStatus")),
            x.get("owner"),
            parseDate(x.get("targetDate")),
            x.get("rollbackPlan"),
            x.get("pirNotes"),
            id
        );
        return jdbc.queryForMap("select * from change_request where id=?", id);
    }

    // 7. Incident, Issue & SNCR Management
    @GetMapping("/incidents")
    public List<Map<String, Object>> incidents() {
        return jdbc.queryForList("select * from incident order by occurred_at desc nulls last, id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/incidents")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createIncident(@RequestBody Map<String, Object> x, Authentication auth) {
        required(x, "incidentCode", "title", "severity");
        String code = upper(x.get("incidentCode"));
        ensureUnique("incident", "incident_code", code);
        Long id = jdbc.queryForObject(
            """
            insert into incident(incident_code, title, category, severity, occurred_at, reported_by, owner, status, root_cause, financial_impact, non_permissible_amount, charity_ledger_ref, capa_action, due_date, updated_at)
            values (?,?,?,?,now(),?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("title")),
            upperOrDefault(x.get("category"), "OPERATIONAL"),
            upperOrDefault(x.get("severity"), "MEDIUM"),
            strOrDefault(x.get("reportedBy"), auth != null ? auth.getName() : "system"),
            x.get("owner"),
            upperOrDefault(x.get("status"), "OPEN"),
            x.get("rootCause"),
            decimalOrZero(x.get("financialImpact")),
            decimalOrZero(x.get("nonPermissibleAmount")),
            x.get("charityLedgerRef"),
            x.get("capaAction"),
            parseDate(x.get("dueDate"))
        );
        return jdbc.queryForMap("select * from incident where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/incidents/{id}")
    public Map<String, Object> updateIncident(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("incident", id);
        jdbc.update(
            """
            update incident set
              title = coalesce(?, title),
              category = coalesce(?, category),
              severity = coalesce(?, severity),
              owner = coalesce(?, owner),
              status = coalesce(?, status),
              root_cause = coalesce(?, root_cause),
              financial_impact = coalesce(?, financial_impact),
              non_permissible_amount = coalesce(?, non_permissible_amount),
              charity_ledger_ref = coalesce(?, charity_ledger_ref),
              capa_action = coalesce(?, capa_action),
              due_date = coalesce(?, due_date),
              updated_at = now()
            where id = ?
            """,
            x.get("title"),
            upperNullable(x.get("category")),
            upperNullable(x.get("severity")),
            x.get("owner"),
            upperNullable(x.get("status")),
            x.get("rootCause"),
            decimalOrNull(x.get("financialImpact")),
            decimalOrNull(x.get("nonPermissibleAmount")),
            x.get("charityLedgerRef"),
            x.get("capaAction"),
            parseDate(x.get("dueDate")),
            id
        );
        return jdbc.queryForMap("select * from incident where id=?", id);
    }

    // 8. KPI & KRI Management (Auto-evaluates breach_status)
    @GetMapping("/indicators")
    public List<Map<String, Object>> indicators() {
        return jdbc.queryForList("select * from indicator order by id asc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/indicators")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createIndicator(@RequestBody Map<String, Object> x) {
        required(x, "code", "name", "indicatorType");
        String code = upper(x.get("code"));
        ensureUnique("indicator", "code", code);
        BigDecimal threshold = decimalOrZero(x.get("threshold"));
        BigDecimal current = decimalOrZero(x.get("currentValue"));
        BigDecimal target = decimalOrZero(x.get("targetValue"));
        String direction = upperOrDefault(x.get("direction"), "LOWER_IS_BETTER");
        String breach = computeBreach(current, threshold, direction);
        Long id = jdbc.queryForObject(
            """
            insert into indicator(code, name, indicator_type, domain, threshold, current_value, target_value, direction, unit, owner, status, breach_status, escalation_note, last_measured_at)
            values (?,?,?,?,?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("name")),
            upperOrDefault(x.get("indicatorType"), "KRI"),
            strOrDefault(x.get("domain"), "Enterprise Risk"),
            threshold,
            current,
            target,
            direction,
            x.get("unit"),
            x.get("owner"),
            upperOrDefault(x.get("status"), "ACTIVE"),
            breach,
            x.get("escalationNote")
        );
        return jdbc.queryForMap("select * from indicator where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/indicators/{id}")
    public Map<String, Object> updateIndicator(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("indicator", id);
        Map<String, Object> prev = jdbc.queryForMap("select * from indicator where id=?", id);
        BigDecimal nextThreshold = decimalOrNull(x.get("threshold")) != null
            ? decimalOrNull(x.get("threshold"))
            : toBigDecimal(prev.get("threshold"));
        BigDecimal nextCurrent = decimalOrNull(x.get("currentValue")) != null
            ? decimalOrNull(x.get("currentValue"))
            : toBigDecimal(prev.get("current_value"));
        String nextDir = x.get("direction") != null
            ? upper(x.get("direction"))
            : Objects.toString(prev.get("direction"), "LOWER_IS_BETTER");
        String breach = computeBreach(nextCurrent, nextThreshold, nextDir);

        jdbc.update(
            """
            update indicator set
              name = coalesce(?, name),
              domain = coalesce(?, domain),
              threshold = ?,
              current_value = ?,
              target_value = coalesce(?, target_value),
              direction = ?,
              unit = coalesce(?, unit),
              owner = coalesce(?, owner),
              status = coalesce(?, status),
              breach_status = ?,
              escalation_note = coalesce(?, escalation_note),
              last_measured_at = now()
            where id = ?
            """,
            x.get("name"),
            x.get("domain"),
            nextThreshold,
            nextCurrent,
            decimalOrNull(x.get("targetValue")),
            nextDir,
            x.get("unit"),
            x.get("owner"),
            upperNullable(x.get("status")),
            breach,
            x.get("escalationNote"),
            id
        );
        return jdbc.queryForMap("select * from indicator where id=?", id);
    }

    // 9. Privacy & Data Governance (RoPA)
    @GetMapping("/privacy/processing")
    public List<Map<String, Object>> privacyProcessing() {
        return jdbc.queryForList("select * from privacy_processing order by id desc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/privacy/processing")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createPrivacyProcessing(@RequestBody Map<String, Object> x) {
        required(x, "activityName");
        Long id = jdbc.queryForObject(
            """
            insert into privacy_processing(activity_name, purpose, data_categories, lawful_basis, owner, retention_period, risk_level, classification, cross_border_transfer, dpia_status, status, last_reviewed_at)
            values (?,?,?,?,?,?,?,?,?,?,?,current_date) returning id
            """,
            Long.class,
            str(x.get("activityName")),
            x.get("purpose"),
            x.get("dataCategories"),
            x.get("lawfulBasis"),
            x.get("owner"),
            x.get("retentionPeriod"),
            upperOrDefault(x.get("riskLevel"), "MEDIUM"),
            upperOrDefault(x.get("classification"), "CONFIDENTIAL"),
            boolOrDefault(x.get("crossBorderTransfer"), false),
            upperOrDefault(x.get("dpiaStatus"), "COMPLETED"),
            upperOrDefault(x.get("status"), "ACTIVE")
        );
        return jdbc.queryForMap("select * from privacy_processing where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/privacy/processing/{id}")
    public Map<String, Object> updatePrivacyProcessing(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("privacy_processing", id);
        jdbc.update(
            """
            update privacy_processing set
              activity_name = coalesce(?, activity_name),
              purpose = coalesce(?, purpose),
              data_categories = coalesce(?, data_categories),
              lawful_basis = coalesce(?, lawful_basis),
              owner = coalesce(?, owner),
              retention_period = coalesce(?, retention_period),
              risk_level = coalesce(?, risk_level),
              classification = coalesce(?, classification),
              cross_border_transfer = coalesce(?, cross_border_transfer),
              dpia_status = coalesce(?, dpia_status),
              status = coalesce(?, status),
              last_reviewed_at = current_date
            where id = ?
            """,
            x.get("activityName"),
            x.get("purpose"),
            x.get("dataCategories"),
            x.get("lawfulBasis"),
            x.get("owner"),
            x.get("retentionPeriod"),
            upperNullable(x.get("riskLevel")),
            upperNullable(x.get("classification")),
            x.get("crossBorderTransfer") instanceof Boolean b ? b : null,
            upperNullable(x.get("dpiaStatus")),
            upperNullable(x.get("status")),
            id
        );
        return jdbc.queryForMap("select * from privacy_processing where id=?", id);
    }

    // 10. Program Management (R1-R6 Roadmap)
    @GetMapping("/program/initiatives")
    public List<Map<String, Object>> programInitiatives() {
        return jdbc.queryForList("select * from program_initiative order by release_phase asc, id asc");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/program/initiatives")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createInitiative(@RequestBody Map<String, Object> x) {
        required(x, "code", "title");
        String code = upper(x.get("code"));
        ensureUnique("program_initiative", "code", code);
        int progress = Math.max(0, Math.min(100, intOrDefault(x.get("progress"), 0)));
        Long id = jdbc.queryForObject(
            """
            insert into program_initiative(code, title, release_phase, domain, owner, start_date, target_date, status, progress, budget_status, milestones_notes, updated_at)
            values (?,?,?,?,?,?,?,?,?,?,?,now()) returning id
            """,
            Long.class,
            code,
            str(x.get("title")),
            upperOrDefault(x.get("releasePhase"), "R1"),
            strOrDefault(x.get("domain"), "Platform Core"),
            x.get("owner"),
            parseDate(x.get("startDate")),
            parseDate(x.get("targetDate")),
            upperOrDefault(x.get("status"), progress >= 100 ? "COMPLETED" : "PLANNED"),
            progress,
            upperOrDefault(x.get("budgetStatus"), "ON_TRACK"),
            x.get("milestonesNotes")
        );
        return jdbc.queryForMap("select * from program_initiative where id=?", id);
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/program/initiatives/{id}")
    public Map<String, Object> updateInitiative(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("program_initiative", id);
        Integer progress = intOrNull(x.get("progress"));
        if (progress != null) {
            progress = Math.max(0, Math.min(100, progress));
        }
        jdbc.update(
            """
            update program_initiative set
              title = coalesce(?, title),
              release_phase = coalesce(?, release_phase),
              domain = coalesce(?, domain),
              owner = coalesce(?, owner),
              start_date = coalesce(?, start_date),
              target_date = coalesce(?, target_date),
              status = coalesce(?, status),
              progress = coalesce(?, progress),
              budget_status = coalesce(?, budget_status),
              milestones_notes = coalesce(?, milestones_notes),
              updated_at = now()
            where id = ?
            """,
            x.get("title"),
            upperNullable(x.get("releasePhase")),
            x.get("domain"),
            x.get("owner"),
            parseDate(x.get("startDate")),
            parseDate(x.get("targetDate")),
            upperNullable(x.get("status")),
            progress,
            upperNullable(x.get("budgetStatus")),
            x.get("milestonesNotes"),
            id
        );
        return jdbc.queryForMap("select * from program_initiative where id=?", id);
    }

    // 11. IT Infrastructure Controls, Assessments & Responses
    @GetMapping("/infrastructure/controls")
    public List<Map<String, Object>> infraControls(@RequestParam(required = false) String domainCode) {
        if (StringUtils.hasText(domainCode)) {
            return jdbc.queryForList(
                """
                select c.id, c.domain_id, d.code as domain_code, c.control_ref, c.title, c.pillar, c.criticality, c.guidance
                from infrastructure_control c
                join infrastructure_domain d on d.id = c.domain_id
                where upper(d.code) = upper(?)
                order by c.control_ref asc
                """,
                domainCode.trim()
            );
        }
        return jdbc.queryForList(
            """
            select c.id, c.domain_id, d.code as domain_code, c.control_ref, c.title, c.pillar, c.criticality, c.guidance
            from infrastructure_control c
            join infrastructure_domain d on d.id = c.domain_id
            order by d.id asc, c.control_ref asc
            """
        );
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping(value = "/infrastructure/controls/import", consumes = "multipart/form-data")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> importInfraControls(@RequestPart("file") MultipartFile file) throws Exception {
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Uploaded file is empty");
        }
        String name = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(), "controls.csv"));
        String lowerName = name.toLowerCase(Locale.ROOT);
        if (!lowerName.endsWith(".csv") && !lowerName.endsWith(".xlsx")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only .csv and .xlsx files are supported");
        }

        List<String[]> rows = new ArrayList<>();
        if (lowerName.endsWith(".csv")) {
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (!line.isBlank()) {
                        rows.add(line.split(",", -1));
                    }
                }
            }
        } else {
            try (InputStream in = file.getInputStream(); Workbook wb = WorkbookFactory.create(in)) {
                Sheet sheet = wb.getSheetAt(0);
                DataFormatter fmt = new DataFormatter();
                for (Row row : sheet) {
                    rows.add(new String[]{
                        fmt.formatCellValue(row.getCell(0)),
                        fmt.formatCellValue(row.getCell(1)),
                        fmt.formatCellValue(row.getCell(2)),
                        fmt.formatCellValue(row.getCell(3)),
                        fmt.formatCellValue(row.getCell(4)),
                        fmt.formatCellValue(row.getCell(5))
                    });
                }
            }
        }

        Map<String, Long> domainIdByCode = new HashMap<>();
        for (Map<String, Object> d : jdbc.queryForList("select id, code from infrastructure_domain")) {
            domainIdByCode.put(Objects.toString(d.get("code"), "").toUpperCase(Locale.ROOT), ((Number) d.get("id")).longValue());
        }

        int imported = 0;
        int rejected = 0;
        for (int i = 0; i < rows.size(); i++) {
            String[] r = rows.get(i);
            String domainCode = r.length > 0 ? cleanCell(r[0]).toUpperCase(Locale.ROOT) : "";
            String controlRef = r.length > 1 ? cleanCell(r[1]).toUpperCase(Locale.ROOT) : "";
            String title = r.length > 2 ? cleanCell(r[2]) : "";
            String pillar = r.length > 3 ? cleanCell(r[3]).toUpperCase(Locale.ROOT) : "RELIABILITY";
            String criticality = r.length > 4 ? cleanCell(r[4]).toUpperCase(Locale.ROOT) : "HIGH";
            String guidance = r.length > 5 ? cleanCell(r[5]) : "";

            if (i == 0 && ("DOMAIN".equals(domainCode) || "DOMAIN_CODE".equals(domainCode) || "CONTROL_REF".equals(controlRef))) {
                continue;
            }
            Long domainId = domainIdByCode.get(domainCode);
            if (domainId == null || !StringUtils.hasText(controlRef) || !StringUtils.hasText(title)) {
                rejected++;
                continue;
            }
            jdbc.update(
                """
                insert into infrastructure_control(domain_id, control_ref, title, pillar, criticality, guidance)
                values (?,?,?,?,?,?)
                on conflict (control_ref) do update set
                  domain_id = excluded.domain_id,
                  title = excluded.title,
                  pillar = excluded.pillar,
                  criticality = excluded.criticality,
                  guidance = excluded.guidance
                """,
                domainId, controlRef, title,
                pillar.isBlank() ? "RELIABILITY" : pillar,
                criticality.isBlank() ? "HIGH" : criticality,
                guidance
            );
            imported++;
        }
        return Map.of("filename", name, "importedRows", imported, "rejectedRows", rejected);
    }

    @GetMapping("/infrastructure/assessments")
    public List<Map<String, Object>> infraAssessments() {
        return jdbc.queryForList(
            """
            select a.*,
                   count(r.id) as total_controls,
                   count(r.id) filter (where upper(coalesce(r.answer, '')) = 'YES') as compliant_count,
                   count(r.id) filter (where upper(coalesce(r.answer, '')) in ('NO', 'PARTIAL', 'FAIL')) as gap_count
            from infrastructure_assessment a
            left join infrastructure_response r on r.assessment_id = a.id
            group by a.id
            order by a.id desc
            """
        );
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PostMapping("/infrastructure/assessments")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createInfraAssessment(@RequestBody Map<String, Object> x, Authentication auth) {
        required(x, "name");
        String assessor = strOrDefault(x.get("assessor"), auth != null ? auth.getName() : "Head of IT Infrastructure");
        Long id = jdbc.queryForObject(
            "insert into infrastructure_assessment(name, assessor, assessment_date, status) values (?,?,coalesce(?, current_date),?) returning id",
            Long.class,
            str(x.get("name")),
            assessor,
            parseDate(x.get("assessmentDate")),
            upperOrDefault(x.get("status"), "IN_PROGRESS")
        );
        jdbc.update(
            """
            insert into infrastructure_response(assessment_id, control_id, answer, status, owner)
            select ?, c.id, 'UNANSWERED', 'OPEN', ?
            from infrastructure_control c
            on conflict (assessment_id, control_id) do nothing
            """,
            id, assessor
        );
        return jdbc.queryForMap("select * from infrastructure_assessment where id=?", id);
    }

    @GetMapping("/infrastructure/assessments/{id}/responses")
    public List<Map<String, Object>> infraResponses(@PathVariable long id) {
        exists("infrastructure_assessment", id);
        return jdbc.queryForList(
            """
            select r.*, c.control_ref, c.title as control_title, c.pillar, c.criticality, c.guidance,
                   d.code as domain_code, d.name as domain_name
            from infrastructure_response r
            join infrastructure_control c on c.id = r.control_id
            join infrastructure_domain d on d.id = c.domain_id
            where r.assessment_id = ?
            order by d.id asc, c.control_ref asc
            """,
            id
        );
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/infrastructure/responses/{id}")
    public Map<String, Object> updateInfraResponse(@PathVariable long id, @RequestBody Map<String, Object> x) {
        exists("infrastructure_response", id);
        jdbc.update(
            """
            update infrastructure_response set
              answer = coalesce(?, answer),
              evidence_note = coalesce(?, evidence_note),
              gap = coalesce(?, gap),
              recommendation = coalesce(?, recommendation),
              owner = coalesce(?, owner),
              target_date = coalesce(?, target_date),
              status = coalesce(?, status)
            where id = ?
            """,
            upperNullable(x.get("answer")),
            x.get("evidenceNote"),
            x.get("gap"),
            x.get("recommendation"),
            x.get("owner"),
            parseDate(x.get("targetDate")),
            upperNullable(x.get("status")),
            id
        );
        return jdbc.queryForMap(
            """
            select r.*, c.control_ref, c.title as control_title, c.pillar, c.criticality, c.guidance,
                   d.code as domain_code, d.name as domain_name
            from infrastructure_response r
            join infrastructure_control c on c.id = r.control_id
            join infrastructure_domain d on d.id = c.domain_id
            where r.id = ?
            """,
            id
        );
    }

    // 12. Workspace Configuration
    @PreAuthorize("hasRole('GRC_ADMIN')")
    @GetMapping("/admin/config")
    public Map<String, Object> getConfig() {
        return jdbc.queryForMap("select * from workspace_config where id = 1");
    }

    @PreAuthorize("hasRole('GRC_ADMIN')")
    @PatchMapping("/admin/config")
    public Map<String, Object> updateConfig(@RequestBody Map<String, Object> x, Authentication auth) {
        String actor = auth != null ? auth.getName() : "admin";
        jdbc.update(
            """
            update workspace_config set
              organization_name = coalesce(?, organization_name),
              ifb_operating_model = coalesce(?, ifb_operating_model),
              default_review_cadence = coalesce(?, default_review_cadence),
              risk_appetite_threshold = coalesce(?, risk_appetite_threshold),
              overdue_escalation_days = coalesce(?, overdue_escalation_days),
              enforce_shariah_launch_gate = coalesce(?, enforce_shariah_launch_gate),
              updated_by = ?,
              updated_at = now()
            where id = 1
            """,
            x.get("organizationName"),
            upperNullable(x.get("ifbOperatingModel")),
            x.get("defaultReviewCadence"),
            intOrNull(x.get("riskAppetiteThreshold")),
            intOrNull(x.get("overdueEscalationDays")),
            x.get("enforceShariahLaunchGate") instanceof Boolean b ? b : null,
            actor
        );
        return jdbc.queryForMap("select * from workspace_config where id = 1");
    }

    private void exists(String table, long id) {
        if (!ALLOWED_TABLES.contains(table)) {
            throw new IllegalArgumentException("Invalid table: " + table);
        }
        Integer count = jdbc.queryForObject("select count(*) from " + table + " where id = ?", Integer.class, id);
        if (count == null || count == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private void ensureUnique(String table, String column, String code) {
        if (!ALLOWED_TABLES.contains(table)) {
            throw new IllegalArgumentException("Invalid table");
        }
        if (!Set.of("policy_code", "resolution_code", "ruling_code", "product_code", "entry_code", "rfc_code", "incident_code", "code").contains(column)) {
            throw new IllegalArgumentException("Invalid column");
        }
        Integer dup = jdbc.queryForObject("select count(*) from " + table + " where upper(" + column + ") = ?", Integer.class, code);
        if (dup != null && dup > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, code + " already exists");
        }
    }

    private static String computeBreach(BigDecimal current, BigDecimal threshold, String direction) {
        if ("HIGHER_IS_BETTER".equalsIgnoreCase(direction)) {
            if (current.compareTo(threshold.multiply(new BigDecimal("0.9"))) < 0) return "RED";
            if (current.compareTo(threshold) < 0) return "AMBER";
            return "GREEN";
        }
        if (threshold.compareTo(BigDecimal.ZERO) <= 0) {
            return current.compareTo(BigDecimal.ZERO) > 0 ? "RED" : "GREEN";
        }
        if (current.compareTo(threshold) > 0) return "RED";
        if (current.compareTo(threshold.multiply(new BigDecimal("0.5"))) >= 0) return "AMBER";
        return "GREEN";
    }

    private static void required(Map<String, Object> x, String... keys) {
        for (String k : keys) {
            if (!StringUtils.hasText(Objects.toString(x.get(k), ""))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, k + " is required");
            }
        }
    }

    private static String str(Object v) {
        return Objects.toString(v, "").trim();
    }

    private static String strOrDefault(Object v, String def) {
        String s = str(v);
        return s.isEmpty() ? def : s;
    }

    private static String upper(Object v) {
        return str(v).toUpperCase(Locale.ROOT);
    }

    private static String upperOrDefault(Object v, String def) {
        String s = upper(v);
        return s.isEmpty() ? def : s;
    }

    private static String upperNullable(Object v) {
        if (v == null) return null;
        String s = upper(v);
        return s.isEmpty() ? null : s;
    }

    private static Integer intOrNull(Object v) {
        try {
            if (v == null) return null;
            String s = v.toString().trim();
            return s.isEmpty() ? null : Integer.valueOf(s);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected integer value");
        }
    }

    private static int intOrDefault(Object v, int def) {
        Integer n = intOrNull(v);
        return n != null ? n : def;
    }

    private static boolean boolOrDefault(Object v, boolean def) {
        if (v instanceof Boolean b) return b;
        if (v == null) return def;
        String s = v.toString().trim();
        return s.isEmpty() ? def : "true".equalsIgnoreCase(s);
    }

    private static BigDecimal decimalOrNull(Object v) {
        try {
            if (v == null) return null;
            String s = v.toString().trim();
            return s.isEmpty() ? null : new BigDecimal(s);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected decimal value");
        }
    }

    private static BigDecimal decimalOrZero(Object v) {
        BigDecimal d = decimalOrNull(v);
        return d != null ? d : BigDecimal.ZERO;
    }

    private static BigDecimal toBigDecimal(Object v) {
        if (v instanceof BigDecimal b) return b;
        if (v instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return decimalOrZero(v);
    }

    private static LocalDate parseDate(Object v) {
        try {
            if (v == null) return null;
            String s = v.toString().trim();
            return s.isEmpty() ? null : LocalDate.parse(s.substring(0, Math.min(10, s.length())));
        } catch (Exception e) {
            return null;
        }
    }

    private static String cleanCell(String val) {
        if (val == null) return "";
        String t = val.trim();
        if (t.length() >= 2 && t.startsWith("\"") && t.endsWith("\"")) {
            return t.substring(1, t.length() - 1).trim();
        }
        return t;
    }
}
