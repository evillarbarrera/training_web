import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LigaService } from '../../services/liga.service';

@Component({
  selector: 'app-cargar-resultado-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cargar-resultado-modal.component.html',
  styleUrls: ['./cargar-resultado-modal.component.scss']
})
export class CargarResultadoModalComponent {
  @Input() partido: any = null;
  @Input() reglasPuntos: any = null;
  @Output() cerrar = new EventEmitter<boolean>();

  set1_p1: number = 0; set1_p2: number = 0;
  set2_p1: number = 0; set2_p2: number = 0;
  set3_p1: number = 0; set3_p2: number = 0;

  esWO: boolean = false;
  parejaWoPerdedoraId: number | 'ambas' | null = null;
  puntosDobleWoP1: number = 1;
  puntosDobleWoP2: number = 1;
  loading: boolean = false;
  errorMsj: string = '';

  constructor(private ligaService: LigaService) {}

  get esDobleWO(): boolean {
    return this.esWO && this.parejaWoPerdedoraId === 'ambas';
  }

  ngOnInit(): void {
    const defaultDobleWo =
      this.reglasPuntos && this.reglasPuntos.puntos_doble_wo !== undefined && this.reglasPuntos.puntos_doble_wo !== null
        ? Number(this.reglasPuntos.puntos_doble_wo)
        : 1;
    this.puntosDobleWoP1 = defaultDobleWo;
    this.puntosDobleWoP2 = defaultDobleWo;

    if (this.partido) {
      this.set1_p1 = parseInt(this.partido.set1_p1, 10) || 0;
      this.set1_p2 = parseInt(this.partido.set1_p2, 10) || 0;
      this.set2_p1 = parseInt(this.partido.set2_p1, 10) || 0;
      this.set2_p2 = parseInt(this.partido.set2_p2, 10) || 0;
      this.set3_p1 = parseInt(this.partido.set3_p1, 10) || 0;
      this.set3_p2 = parseInt(this.partido.set3_p2, 10) || 0;
      this.esWO =
        this.partido.es_wo == 1 ||
        this.partido.es_wo === true ||
        this.partido.es_wo === '1' ||
        this.partido.es_wo === 'true' ||
        this.partido.estado === 'Walkover';

      let obsDobleWo = false;
      if (this.partido.observaciones) {
        try {
          const obs = typeof this.partido.observaciones === 'string'
            ? JSON.parse(this.partido.observaciones)
            : this.partido.observaciones;
          obsDobleWo = !!obs?.doble_wo;
        } catch {}
      }

      if (this.esWO && (obsDobleWo || !this.partido.pareja_ganadora_id)) {
        this.parejaWoPerdedoraId = 'ambas';
        if (this.partido.puntos_p1 !== undefined && this.partido.puntos_p1 !== null && this.partido.puntos_p1 !== '') {
          this.puntosDobleWoP1 = Number(this.partido.puntos_p1);
        }
        if (this.partido.puntos_p2 !== undefined && this.partido.puntos_p2 !== null && this.partido.puntos_p2 !== '') {
          this.puntosDobleWoP2 = Number(this.partido.puntos_p2);
        }
      } else if (this.partido.pareja_wo_perdedora_id) {
        this.parejaWoPerdedoraId = parseInt(this.partido.pareja_wo_perdedora_id, 10);
      } else if (this.esWO && this.partido.pareja_ganadora_id) {
        const ganadorId = Number(this.partido.pareja_ganadora_id);
        this.parejaWoPerdedoraId = ganadorId === Number(this.partido.pareja1_id)
          ? Number(this.partido.pareja2_id)
          : Number(this.partido.pareja1_id);
      } else {
        this.parejaWoPerdedoraId = null;
      }
    }
  }

  guardar(): void {
    this.errorMsj = '';

    if (this.esWO && (!this.parejaWoPerdedoraId || String(this.parejaWoPerdedoraId) === 'null')) {
      this.errorMsj = 'Debes seleccionar qué pareja no se presentó o elegir Doble WO (ambas parejas).';
      return;
    }

    this.loading = true;

    const esDoble = this.esDobleWO;
    const payload: any = {
      partido_id: this.partido.id,
      es_wo: this.esWO,
      es_doble_wo: esDoble,
      pareja_wo_perdedora_id: esDoble ? 'ambas' : this.parejaWoPerdedoraId,
      set1_p1: this.set1_p1, set1_p2: this.set1_p2,
      set2_p1: this.set2_p1, set2_p2: this.set2_p2,
      set3_p1: this.set3_p1, set3_p2: this.set3_p2
    };

    if (esDoble) {
      payload.puntos_p1 = Number(this.puntosDobleWoP1 ?? 1);
      payload.puntos_p2 = Number(this.puntosDobleWoP2 ?? 1);
    }

    this.ligaService.guardarResultado(payload).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.cerrar.emit(true);
        } else {
          this.errorMsj = res.error || 'Error al guardar resultado';
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsj = 'Error en el servidor al guardar el resultado';
        console.error(err);
      }
    });
  }

  cancelar(): void {
    this.cerrar.emit(false);
  }
}
