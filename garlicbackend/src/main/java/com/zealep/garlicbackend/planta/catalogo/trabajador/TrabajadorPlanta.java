package com.zealep.garlicbackend.planta.catalogo.trabajador;

import com.zealep.garlicbackend.tercero.rol.RolPersonaEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Trabajador de planta (ERP E2). La modalidad de pago llega con el tareo (E6, pregunta P7). */
@Entity
@Table(name = "trabajador_planta")
public class TrabajadorPlanta extends RolPersonaEntity {
}
