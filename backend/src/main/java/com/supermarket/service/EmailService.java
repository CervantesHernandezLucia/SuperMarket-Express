package com.supermarket.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.supermarket.dto.InfraDtos;
import com.supermarket.exception.BusinessException;
import com.supermarket.model.DetalleVenta;
import com.supermarket.model.Producto;
import com.supermarket.model.Venta;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");

    private static final String BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

    private final JavaMailSender mailSender;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${app.mail.enabled:true}")
    private boolean mailEnabled;

    @Value("${app.mail.from:no-reply@supermarket.local}")
    private String fromAddress;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    @Value("${app.mail.alert-to:}")
    private String alertTo;

    @Value("${app.mail.brevo-api-key:}")
    private String brevoApiKey;

    public EmailService(JavaMailSender mailSender, ObjectMapper objectMapper) {
        this.mailSender = mailSender;
        this.objectMapper = objectMapper;
    }

    public InfraDtos.EmailResponse sendCustomEmail(InfraDtos.EmailRequest req) {
        ensureMailConfigured();
        try {
            sendHtml(req.para(), req.asunto(), buildSimpleHtml(req.asunto(), req.mensaje()));
            String via = hasBrevo() ? "Brevo HTTPS API" : "Gmail SMTP";
            return new InfraDtos.EmailResponse(true, req.para(), "Correo enviado exitosamente vía " + via);
        } catch (Exception ex) {
            log.error("Error enviando correo manual a {}: {}", req.para(), ex.getMessage());
            throw new BusinessException("No se pudo enviar el correo: " + ex.getMessage());
        }
    }

    public boolean sendVentaReceiptSafely(Venta venta) {
        String destinatario = venta.getCliente().getEmail();
        if (!isConfigured() || destinatario == null || destinatario.isBlank()) {
            log.info("Envío de ticket omitido para venta {} (SMTP no configurado o cliente sin email).", venta.getFolio());
            return false;
        }
        try {
            String asunto = "Ticket de compra " + venta.getFolio() + " - SuperMarket Express";
            sendHtml(destinatario, asunto, buildVentaHtml(venta));
            return true;
        } catch (Exception ex) {
            log.warn("No se pudo enviar el ticket de la venta {} a {}: {}", venta.getFolio(), destinatario, ex.getMessage());
            return false;
        }
    }

    public void sendLowStockAlertSafely(List<Producto> productosBajos) {
        if (!isConfigured() || productosBajos.isEmpty() || alertTo == null || alertTo.isBlank()) {
            return;
        }
        try {
            String asunto = "Alerta de Stock Bajo - SuperMarket Express";
            sendHtml(alertTo, asunto, buildLowStockHtml(productosBajos));
        } catch (Exception ex) {
            log.warn("No se pudo enviar alerta de stock bajo a {}: {}", alertTo, ex.getMessage());
        }
    }

    private boolean hasBrevo() {
        return brevoApiKey != null && !brevoApiKey.isBlank();
    }

    private boolean hasSmtp() {
        return smtpUsername != null && !smtpUsername.isBlank();
    }

    private boolean isConfigured() {
        return mailEnabled && (hasBrevo() || hasSmtp());
    }

    private void ensureMailConfigured() {
        if (!mailEnabled) {
            throw new BusinessException("El servicio de correo está deshabilitado (MAIL_ENABLED=false).");
        }
        if (!hasBrevo() && !hasSmtp()) {
            throw new BusinessException("Servicio de correo no configurado. Define BREVO_API_KEY (HTTPS para Render) o MAIL_USER y MAIL_PASS (SMTP local).");
        }
    }

    private void sendHtml(String to, String subject, String htmlBody) throws Exception {
        if (hasBrevo()) {
            sendViaBrevo(to, subject, htmlBody);
            return;
        }
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(fromAddress);
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(htmlBody, true);
        mailSender.send(message);
    }

    private void sendViaBrevo(String to, String subject, String htmlBody) throws Exception {
        Map<String, Object> payload = Map.of(
                "sender", Map.of("name", "SuperMarket Express", "email", fromAddress),
                "to", List.of(Map.of("email", to)),
                "subject", subject,
                "htmlContent", htmlBody
        );
        String json = objectMapper.writeValueAsString(payload);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(BREVO_API_URL))
                .timeout(Duration.ofSeconds(15))
                .header("api-key", brevoApiKey.trim())
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new RuntimeException("Brevo API respondió HTTP " + response.statusCode() + ": " + response.body());
        }
    }

    private String buildSimpleHtml(String titulo, String cuerpo) {
        return """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px;">
                    <h2 style="color: #800021; margin-top: 0;">SuperMarket Express</h2>
                    <h3 style="color: #0080ff;">%s</h3>
                    <p style="font-size: 14px; color: #333;">%s</p>
                    <hr style="border: none; border-top: 1px solid #eee;"/>
                    <p style="font-size: 12px; color: #777;">Notificación automática generada por SuperMarket Express API.</p>
                </div>
                """.formatted(escape(titulo), escape(cuerpo).replace("\n", "<br/>"));
    }

    private String buildVentaHtml(Venta venta) {
        StringBuilder rows = new StringBuilder();
        for (DetalleVenta d : venta.getDetalles()) {
            rows.append("""
                    <tr>
                        <td style="padding: 8px; border-bottom: 1px solid #eee;">%s</td>
                        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">%d</td>
                        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">$%.2f</td>
                        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">$%.2f</td>
                    </tr>
                    """.formatted(
                    escape(d.getProducto().getNombre()),
                    d.getCantidad(),
                    d.getPrecioUnitario(),
                    d.getImporte()
            ));
        }

        return """
                <div style="font-family: Arial, sans-serif; max-width: 640px; margin: auto; border: 1px solid #ddd; border-radius: 8px; padding: 24px;">
                    <h2 style="color: #800021; margin: 0;">SuperMarket Express</h2>
                    <p style="color: #555; margin-top: 4px;">Comprobante digital de compra</p>
                    <p>
                        <strong>Folio:</strong> %s<br/>
                        <strong>Fecha:</strong> %s<br/>
                        <strong>Cliente:</strong> %s<br/>
                        <strong>Método de pago:</strong> %s
                    </p>
                    <table style="width: 100%%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
                        <thead>
                            <tr style="background-color: #f5f5f5;">
                                <th style="padding: 8px; text-align: left;">Producto</th>
                                <th style="padding: 8px; text-align: center;">Cant.</th>
                                <th style="padding: 8px; text-align: right;">P. Unit.</th>
                                <th style="padding: 8px; text-align: right;">Importe</th>
                            </tr>
                        </thead>
                        <tbody>%s</tbody>
                    </table>
                    <p style="text-align: right; font-size: 14px;">
                        Subtotal: <strong>$%.2f</strong><br/>
                        IVA (16%%): <strong>$%.2f</strong><br/>
                        <span style="font-size: 16px; color: #800021;">Total: <strong>$%.2f</strong></span>
                    </p>
                </div>
                """.formatted(
                escape(venta.getFolio()),
                venta.getFechaRegistro().format(DATE_FMT),
                escape(venta.getCliente().getNombreCompleto()),
                venta.getMetodoPago().name(),
                rows,
                venta.getSubtotal(),
                venta.getIva(),
                venta.getTotal()
        );
    }

    private String buildLowStockHtml(List<Producto> productos) {
        StringBuilder items = new StringBuilder();
        for (Producto p : productos) {
            items.append("<li><strong>")
                    .append(escape(p.getNombre()))
                    .append("</strong> (Código: ")
                    .append(escape(p.getCodigoBarras()))
                    .append(") — Stock actual: <strong>")
                    .append(p.getStockActual())
                    .append("</strong> / Mínimo: ")
                    .append(p.getStockMinimo())
                    .append("</li>");
        }
        return """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #f0ad4e; border-radius: 8px; padding: 20px;">
                    <h2 style="color: #d9534f; margin-top: 0;">Alerta de Reabastecimiento - SuperMarket Express</h2>
                    <p>Los siguientes productos alcanzaron o bajaron de su stock mínimo tras una venta reciente:</p>
                    <ul>%s</ul>
                </div>
                """.formatted(items);
    }

    private String escape(String text) {
        if (text == null) {
            return "";
        }
        return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;");
    }
}
