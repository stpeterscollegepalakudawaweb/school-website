import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import type { Teacher } from '../lib/types'

const FIELDS = [
  ['name', 'නම'],
  ['subject', 'විෂය'],
  ['phone', 'දුරකථන'],
  ['email', 'ඊමේල්'],
  ['class_in_charge', 'භාර පන්තිය'],
] as const

export default function Teachers() {
  const { profile } = useAuth()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Partial<Teacher> | null>(null)
  const [error, setError] = useState('')
  const [fetching, setFetching] = useState(true)

  async function load() {
    setFetching(true)
    const { data, error } = await supabase
      .from('teachers')
      .select('*')
      .order('name')
    if (error) setError(error.message)
    else setError('')
    setTeachers(data ?? [])
    setFetching(false)
  }

  useEffect(() => {
    if (profile?.role === 'admin') load()
  }, [profile])

  if (!profile) return null
  if (profile.role !== 'admin') return <Navigate to="/app" replace />

  const query = search.trim().toLowerCase()
  const shown = teachers.filter((teacher) =>
    `${teacher.name} ${teacher.subject ?? ''} ${teacher.class_in_charge ?? ''}`
      .toLowerCase()
      .includes(query),
  )

  async function save(event: FormEvent) {
    event.preventDefault()
    const { id, profile_id: _profileId, ...fields } = editing!
    const result = id
      ? await supabase.from('teachers').update(fields).eq('id', id)
      : await supabase.from('teachers').insert(fields)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setEditing(null)
    setError('')
    load()
  }

  async function remove(teacher: Teacher) {
    if (!confirm(`${teacher.name} ගේ දත්ත ස්ථිරවම මකා දමන්නද?`)) return
    const { error } = await supabase.from('teachers').delete().eq('id', teacher.id)
    if (error) setError(error.message)
    else load()
  }

  return (
    <>
      <h2>ගුරුවරු <span className="muted">({teachers.length})</span></h2>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tools">
        <input
          placeholder="නම, විෂය හෝ පන්තිය සොයන්න"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button className="btn" onClick={() => setEditing({})}>+ නව ගුරුවරයා</button>
      </div>
      {editing && (
        <form className="card form" onSubmit={save}>
          {FIELDS.map(([key, label]) => (
            <label key={key}>{label}
              <input
                required={key === 'name'}
                type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
                value={editing[key] ?? ''}
                onChange={(event) => setEditing({ ...editing, [key]: event.target.value })}
              />
            </label>
          ))}
          <div className="tools">
            <button className="btn">සුරකින්න</button>
            <button type="button" onClick={() => setEditing(null)}>අවලංගු කරන්න</button>
          </div>
        </form>
      )}
      <div className="card scroll">
        <table>
          <thead>
            <tr>
              <th>නම</th>
              <th>විෂය</th>
              <th>භාර පන්තිය</th>
              <th>දුරකථන</th>
              <th>ඊමේල්</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {shown.map((teacher) => (
              <tr key={teacher.id}>
                <td><b>{teacher.name}</b></td>
                <td>{teacher.subject}</td>
                <td>{teacher.class_in_charge}</td>
                <td>{teacher.phone}</td>
                <td>{teacher.email}</td>
                <td>
                  <button onClick={() => setEditing(teacher)}>Edit</button>{' '}
                  <button onClick={() => remove(teacher)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!fetching && shown.length === 0 && <p className="muted">ගුරුවරු හමු නොවීය.</p>}
      </div>
    </>
  )
}
