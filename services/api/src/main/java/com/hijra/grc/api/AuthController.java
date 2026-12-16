package com.hijra.grc.api;
import com.hijra.grc.service.AuthService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
@RestController @RequestMapping("/auth")
public class AuthController {
 private final AuthService auth;public AuthController(AuthService a){auth=a;}
 public record LoginRequest(@NotBlank String username,@NotBlank String password){}
 public record RefreshRequest(@NotBlank String refreshToken){}
 @PostMapping("/login") public AuthService.TokenPair login(@RequestBody LoginRequest r){return auth.login(r.username(),r.password());}
 @PostMapping("/refresh") public AuthService.TokenPair refresh(@RequestBody RefreshRequest r){return auth.refresh(r.refreshToken());}
 @PostMapping("/logout") public Map<String,String> logout(@RequestBody RefreshRequest r){auth.logout(r.refreshToken());return Map.of("status","revoked");}
 @GetMapping("/me") public Map<String,Object> me(org.springframework.security.core.Authentication a){
  List<String> authorities = a.getAuthorities().stream()
      .map(auth -> auth.getAuthority().replaceFirst("^ROLE_", ""))
      .toList();
  String role = AuthService.resolveCanonicalRole(authorities);
  return Map.of("username",a.getName(),"role",role,"permissions",AuthService.permissionsFor(role));
 }
}
