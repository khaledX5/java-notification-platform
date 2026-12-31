{{/*
The helpers take a dict: "root" is the chart context, "component" is notification-api or delivery-worker.
*/}}

{{- define "platform.fullname" -}}
{{- printf "%s-%s" .root.Release.Name .component | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/* Labels that never change, because the selector of a Deployment is immutable. */}}
{{- define "platform.selectorLabels" -}}
app.kubernetes.io/name: {{ .component }}
app.kubernetes.io/instance: {{ .root.Release.Name }}
{{- end -}}

{{- define "platform.labels" -}}
{{ include "platform.selectorLabels" . }}
app.kubernetes.io/version: {{ .root.Chart.AppVersion | quote }}
app.kubernetes.io/part-of: {{ .root.Chart.Name }}
app.kubernetes.io/managed-by: {{ .root.Release.Service }}
helm.sh/chart: {{ .root.Chart.Name }}-{{ .root.Chart.Version }}
{{- end -}}

{{- define "platform.image" -}}
{{- $values := .root.Values.image -}}
{{- printf "%s/%s:%s" $values.repository .component ($values.tag | default .root.Chart.AppVersion) -}}
{{- end -}}

{{/* Pod settings both services share. */}}
{{- define "platform.podSettings" -}}
# Every address is set below. The variables Kubernetes adds for each Service in the namespace would only
# get in the way: for a Service called redis, REDIS_PORT is "tcp://10.96.0.12:6379".
enableServiceLinks: false
# Neither service talks to the Kubernetes API.
automountServiceAccountToken: false
# Spring Boot gives running requests up to 30 seconds to finish. This leaves room for the preStop
# pause of the API before them and for closing connections after them.
terminationGracePeriodSeconds: 45
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  runAsGroup: 10001
  seccompProfile:
    type: RuntimeDefault
volumes:
  - name: tmp
    emptyDir: {}
{{- end -}}

{{/* Container settings both services share. */}}
{{- define "platform.containerSettings" -}}
securityContext:
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities:
    drop: ["ALL"]
# The embedded web server needs a place for its working files.
volumeMounts:
  - name: tmp
    mountPath: /tmp
# The other two probes wait for this one, so a slow start is not mistaken for a hang.
startupProbe:
  httpGet:
    path: /actuator/health/liveness
    port: http
  periodSeconds: 3
  failureThreshold: 40
livenessProbe:
  httpGet:
    path: /actuator/health/liveness
    port: http
  periodSeconds: 10
  timeoutSeconds: 3
readinessProbe:
  httpGet:
    path: /actuator/health/readiness
    port: http
  periodSeconds: 5
  timeoutSeconds: 3
{{- end -}}
