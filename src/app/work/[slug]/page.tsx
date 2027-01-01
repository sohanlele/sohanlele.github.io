import { notFound } from 'next/navigation'
import { projects, getProjectBySlug } from '@/content/projects'
import { imageRatio } from '@/lib/image-size'
import { CaseStudy } from './case-study'

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }))
}

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = getProjectBySlug(slug)
  if (!project) notFound()
  const next = projects[(projects.indexOf(project) + 1) % projects.length]
  const sources = [project.heroImage, ...(project.inlineImages ?? []).map((i) => i.src)].filter((s): s is string => !!s)
  return <CaseStudy project={project} next={next} ratios={Object.fromEntries(sources.map((s) => [s, imageRatio(s)]))} />
}
