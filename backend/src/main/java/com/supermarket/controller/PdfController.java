package com.supermarket.controller;

import com.supermarket.service.PdfService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pdf")
@Tag(name = "8. Reportes PDF", description = "Generación de tickets de venta y reporte de inventario en formato PDF")
public class PdfController {

    private final PdfService pdfService;

    public PdfController(PdfService pdfService) {
        this.pdfService = pdfService;
    }

    @GetMapping("/ventas/{id}")
    @Operation(summary = "Descargar ticket de venta en PDF")
    public ResponseEntity<byte[]> ticketVenta(@PathVariable Integer id) {
        byte[] pdf = pdfService.generarTicketVenta(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename("ticket_venta_" + id + ".pdf").build().toString())
                .body(pdf);
    }

    @GetMapping("/inventario")
    @Operation(summary = "Descargar reporte general de inventario en PDF")
    public ResponseEntity<byte[]> reporteInventario() {
        byte[] pdf = pdfService.generarReporteInventario();
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename("reporte_inventario.pdf").build().toString())
                .body(pdf);
    }
}
