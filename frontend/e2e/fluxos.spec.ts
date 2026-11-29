// The main flows on the built app: import a synthetic export, adjust the range, hide a message and
// make every output, with no request leaving the site (ADR 0007).

import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'

const EXPORT = fileURLToPath(new URL('../../fixtures/sinteticas/android-ptbr-individual/Conversa do WhatsApp com Ana Souza/', import.meta.url))

/** Every request the page makes outside its own origin; the test fails if there is any. */
function watchExternalRequests(page: Page): string[] {
  const external: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (!['http:', 'https:'].includes(url.protocol)) return
    if (url.origin !== 'http://127.0.0.1:4173') external.push(request.url())
  })
  return external
}

async function openChat(page: Page) {
  await page.goto('/')
  // The .txt with its attachments, picked together (the synthetic media are placeholders).
  await page.locator('input[type=file][multiple]').setInputFiles(readdirSync(EXPORT).map((name) => join(EXPORT, name)))
  await expect(page.getByRole('heading', { name: 'Ana Souza' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Lucas' })).toBeChecked()
  await page.getByRole('button', { name: 'Abrir conversa' }).click()
  await expect(page.getByText('Bom dia! Tudo certo pra sábado?')).toBeVisible()
}

async function exportAs(page: Page, format: RegExp) {
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Exportar conversa' })
  await dialog.getByRole('radio', { name: format }).check()
  const download = page.waitForEvent('download', { timeout: 45_000 })
  await dialog.getByRole('button', { name: 'Exportar' }).click()
  return download
}

test('imports, adjusts the range, hides a message and shows the redaction', async ({ page }) => {
  const external = watchExternalRequests(page)
  await openChat(page)

  const bubble = page.locator('div.group').filter({ hasText: 'Levo o bolo e as velas' }).first()
  await bubble.hover()
  await bubble.getByRole('button', { name: 'Ações da mensagem' }).click()
  await page.getByRole('menuitem', { name: 'Começar o recorte aqui' }).click()
  await page.getByRole('button', { name: 'Recorte', exact: true }).click()
  await expect(page.getByText(/12 mensagens/)).toBeVisible()

  await bubble.hover()
  await bubble.getByRole('button', { name: 'Ações da mensagem' }).click()
  await page.getByRole('menuitem', { name: 'Ocultar nas exportações' }).click()
  await expect(bubble.getByText('Oculta nas exportações')).toBeVisible()

  expect(external).toEqual([])
})

test('makes the PDF, the screenshots, the strip and the HTML package', async ({ page }) => {
  const external = watchExternalRequests(page)
  await openChat(page)

  const outputs: [RegExp, string][] = [
    [/^PDF Baixa direto/, '.pdf'],
    [/^Prints/, '.zip'],
    [/^Tripa/, '.png'],
    [/^Pacote HTML/, '.zip'],
  ]
  for (const [format, extension] of outputs) {
    const download = await exportAs(page, format)
    expect(download.suggestedFilename(), String(format)).toBe(`Ana Souza 2023-10-14${extension}`)
    expect(await download.failure(), String(format)).toBeNull()
  }
  expect(external).toEqual([])
})

test('opens the print dialog for the printed PDF', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => document.body.setAttribute('data-printed', 'yes')
  })
  await openChat(page)
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Exportar conversa' })
  await dialog.getByRole('radio', { name: /^PDF pela impressão/ }).check()
  await dialog.getByRole('button', { name: 'Exportar' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes')
  await expect(page.locator('#print-root')).toContainText('Hash SHA-256 da exportação')
})

/** A chat with Ana from November 2023 to February 2024, long enough to scroll through. */
function monthsChat(): string {
  const lines: string[] = []
  for (const [month, year] of [[11, 2023], [12, 2023], [1, 2024], [2, 2024]]) {
    const name = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(year, month - 1))
    for (let day = 1; day <= 5; day++) {
      for (let hour = 8; hour < 14; hour++) {
        const date = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year} ${hour}:00`
        lines.push(`${date} - ${hour % 2 ? 'Lucas' : 'Ana Souza'}: Recado ${day} de ${name} de ${year}, ${hour}h`)
      }
    }
  }
  return lines.join('\n')
}

test('runs through the months with the scrubber', async ({ page }) => {
  await page.goto('/')
  await page
    .locator('input[type=file][multiple]')
    .setInputFiles({ name: 'Conversa do WhatsApp com Ana Souza.txt', mimeType: 'text/plain', buffer: Buffer.from(monthsChat()) })
  await page.getByRole('button', { name: 'Abrir conversa' }).click()
  const scrubber = page.getByRole('slider', { name: 'Ir para um mês' })
  await expect(scrubber).toHaveAttribute('aria-valuetext', 'novembro de 2023')

  await scrubber.focus()
  await scrubber.press('End')
  await expect(scrubber).toHaveAttribute('aria-valuetext', 'fevereiro de 2024')
  await expect(page.getByText('Recado 1 de fevereiro de 2024, 8h')).toBeVisible()

  // Dragged back to the top, the handle shows the month it passes and the years along the track.
  await page.getByText('Recado 1 de fevereiro de 2024, 8h').hover()
  const handle = (await scrubber.boundingBox())!
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + handle.width / 2, 0, { steps: 8 })
  await expect(scrubber).toHaveAttribute('aria-valuetext', 'novembro de 2023')
  await expect(page.getByText('2024', { exact: true })).toBeVisible()
  await page.mouse.up()
  await expect(page.getByText('Recado 1 de novembro de 2023, 8h')).toBeVisible()
})

test('animates what opens and closes, unless the system asks for less motion', async ({ page }) => {
  await openChat(page)
  const dialog = page.locator('[aria-labelledby=export-title]')

  // Ten times slower, the exit of the export dialog can be watched: still on screen, but out of reach.
  const devtools = await page.context().newCDPSession(page)
  await devtools.send('Animation.enable')
  await devtools.send('Animation.setPlaybackRate', { playbackRate: 0.1 })
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  await expect(dialog).toHaveCSS('animation-name', 'pop-in')
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(dialog).toHaveCSS('animation-name', 'pop-out')
  await expect(page.locator('[data-leaving][inert]')).toHaveCount(1)
  await expect(page.getByRole('dialog', { name: 'Exportar conversa' })).toHaveCount(0)
  await expect(dialog).toHaveCount(0)
  await devtools.send('Animation.setPlaybackRate', { playbackRate: 1 })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  await expect(dialog).toHaveCSS('animation-duration', '0s')
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(dialog).toHaveCount(0)
})

test('shows the privacy page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Privacidade' }).click()
  await expect(page.getByRole('heading', { name: 'Privacidade' })).toBeVisible()
  await expect(page.getByText(/nunca sai do seu aparelho/)).toBeVisible()
})
