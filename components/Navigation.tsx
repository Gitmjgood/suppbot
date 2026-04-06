'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Navigation() {
  const pathname = usePathname()

  const navItems = [
    { href: '/today', label: 'Today' },
    { href: '/intake', label: 'Intake' },
    { href: '/intake/ingredients', label: 'Ingredient Totals' },
    { href: '/goals', label: 'Goals' },
  ]

  return (
    <nav style={{ 
      borderBottom: '1px solid #ddd', 
      marginBottom: '2rem',
      padding: '1rem 0'
    }}>
      <div style={{ 
        maxWidth: 1200, 
        margin: '0 auto', 
        padding: '0 20px',
        display: 'flex',
        gap: '2rem',
        alignItems: 'center'
      }}>
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                textDecoration: 'none',
                color: isActive ? '#0070f3' : '#666',
                fontWeight: isActive ? '600' : '400',
                padding: '0.5rem 0',
                borderBottom: isActive ? '2px solid #0070f3' : '2px solid transparent',
              }}
            >
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

