"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Download } from "lucide-react" // Removed Eye icon
import { Badge } from "@/components/ui/badge"

interface DesignTokens {
  variables: {
    // Typography
    fontFamily?: string
    headerFontFamily?: string
    buttonFontFamily?: string
    formLabelFontSize?: string
    formLabelLineHeight?: string
    formLabelFontWeight?: string
    buttonFontWeight?: string
    buttonFontSize?: string
    buttonLineHeight?: string
    buttonTextTransform?: string
    buttonLetterSpacing?: string

    // Colors
    backgroundColor?: string
    foregroundColor?: string
    primaryColor?: string
    primaryHoverColor?: string
    primaryActiveColor?: string
    primaryForegroundColor?: string
    secondaryColor?: string
    destructiveColor?: string
    destructiveAccentColor?: string
    informativeColor?: string
    informativeAccentColor?: string
    warningColor?: string
    warningAccentColor?: string
    successColor?: string
    successAccentColor?: string
    mutedColor?: string
    mutedForegroundColor?: string
    cardColor?: string
    cardForegroundColor?: string
    popoverColor?: string
    popoverForegroundColor?: string
    alertColor?: string
    alertForegroundColor?: string
    accentColor?: string
    accentForegroundColor?: string
    borderColor?: string
    inputColor?: string
    inputBorderColor?: string
    ringColor?: string

    // Spacing and Layout
    spacingUnit?: string
    borderRadius?: string
    inputBorderRadius?: string
    buttonBorderRadius?: string
    zIndexOverlay?: number

    // Component-specific
    primaryBorderWidth?: string
    secondaryBorderWidth?: string
    destructiveBorderWidth?: string
    primaryButtonFontWeight?: string
    secondaryButtonFontWeight?: string
    destructiveButtonFontWeight?: string
    shiftButtonOnActive?: boolean
  }
}

export default function DesignTokenExtractor() {
  const [url, setUrl] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<DesignTokens | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Removed screenshotUrl state

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!url) return

    setIsLoading(true)
    setError(null)
    setResult(null)
    // Removed setScreenshotUrl(null)

    try {
      const response = await fetch("/api/extract-tokens", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (data.error) {
        throw new Error(data.error)
      }

      setResult(data.tokens)
      // Removed setScreenshotUrl(data.screenshotUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const downloadJSON = () => {
    if (!result) return

    const dataStr = JSON.stringify(result, null, 2)
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr)

    const exportFileDefaultName = "design-tokens.json"

    const linkElement = document.createElement("a")
    linkElement.setAttribute("href", dataUri)
    linkElement.setAttribute("download", exportFileDefaultName)
    linkElement.click()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-gray-900">Design Token Extractor</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Extract design tokens from any website using AI. Simply enter a URL and get structured design tokens
            including colors, typography, spacing, and layout properties.
          </p>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {/* Removed Eye icon */}
              Website Analysis
            </CardTitle>
            <CardDescription>
              Enter a website URL to analyze its design system and extract design tokens
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="url">Website URL</Label>
                <Input
                  id="url"
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing Website...
                  </>
                ) : (
                  "Extract Design Tokens"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {error && (
          <Card className="max-w-2xl mx-auto border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="text-red-800">
                <strong>Error:</strong> {error}
              </div>
            </CardContent>
          </Card>
        )}

        {result && (
          <div className="grid grid-cols-1 gap-8">
            {" "}
            {/* Changed to single column as screenshot is removed */}
            {/* Removed screenshotUrl rendering */}
            <Card className="max-w-2xl mx-auto w-full">
              {" "}
              {/* Adjusted card width for single column */}
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Extracted Design Tokens
                  <Button onClick={downloadJSON} size="sm" variant="outline">
                    <Download className="mr-2 h-4 w-4" />
                    Download JSON
                  </Button>
                </CardTitle>
                <CardDescription>Design tokens extracted from the website</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <Badge variant="secondary">
                      Typography:{" "}
                      {
                        Object.keys(result.variables).filter(
                          (key) =>
                            key.includes("font") ||
                            key.includes("Font") ||
                            key.includes("text") ||
                            key.includes("Text"),
                        ).length
                      }{" "}
                      tokens
                    </Badge>
                    <Badge variant="secondary">
                      Colors:{" "}
                      {
                        Object.keys(result.variables).filter((key) => key.includes("color") || key.includes("Color"))
                          .length
                      }{" "}
                      tokens
                    </Badge>
                  </div>

                  <Textarea
                    value={JSON.stringify(result, null, 2)}
                    readOnly
                    className="font-mono text-sm h-96 resize-none"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
