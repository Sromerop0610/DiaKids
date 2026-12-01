import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import App from '../src/App.jsx'

afterEach(cleanup)

describe('App', () => {
  it('muestra el nombre del proyecto', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'DiaKids' })).toBeTruthy()
  })
})
