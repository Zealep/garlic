import { EyeIcon } from "@phosphor-icons/react/dist/csr/Eye"
import { EyeSlashIcon } from "@phosphor-icons/react/dist/csr/EyeSlash"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

/**
 * Contraseña con "Mostrar" (Modern Web Guidance: autofill-sign-in/up-form). `autoComplete` debe ser
 * `current-password` (entrar) o `new-password` (clave nueva) para que el gestor de contraseñas acierte.
 */
export function CampoClave({
  id,
  etiqueta,
  autoComplete,
  error,
  ayuda,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "type" | "id"> & {
  id: string
  etiqueta: string
  autoComplete: "current-password" | "new-password"
  error?: string
  ayuda?: string
}) {
  const [visible, setVisible] = useState(false)
  const idAyuda = `${id}-ayuda`
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={ayuda ? idAyuda : undefined}
          className="pr-10"
          {...props}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute inset-y-0 right-0 rounded-l-none"
          aria-pressed={visible}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeSlashIcon aria-hidden /> : <EyeIcon aria-hidden />}
        </Button>
      </div>
      {ayuda ? <FieldDescription id={idAyuda}>{ayuda}</FieldDescription> : null}
      <FieldError>{error}</FieldError>
    </Field>
  )
}
