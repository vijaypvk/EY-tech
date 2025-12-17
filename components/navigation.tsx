"use client"

import Link from "next/link"
import { useState } from "react"
import { Menu, X } from "lucide-react"

export function Navigation() {
  const [open, setOpen] = useState(false)

  const links = [
    { href: "/", label: "Dashboard" },
    { href: "/sales-agent", label: "Sales Agent" },
    { href: "/technical-agent", label: "Technical Agent" },
    { href: "/pricing-agent", label: "Pricing Agent" },
    { href: "/master-agent", label: "Master Agent" },
  ]

  return (
    <nav className="border-b border-border bg-card sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold">
            RFP
          </div>
          <span className="font-bold text-lg hidden sm:inline">RFP Automation</span>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-6">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium hover:text-primary transition-smooth">
              {link.label}
            </Link>
          ))}
        </div>

        {/* Mobile Navigation Toggle */}
        <button onClick={() => setOpen(!open)} className="md:hidden p-2" aria-label="Toggle menu">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Mobile Navigation */}
        {open && (
          <div className="absolute top-full left-0 right-0 bg-card border-b border-border md:hidden">
            <div className="p-4 space-y-2">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block text-sm font-medium hover:text-primary transition-smooth py-2"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
