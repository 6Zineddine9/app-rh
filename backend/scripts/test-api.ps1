param([string]$BaseUrl = "http://localhost:3000")

$script:pass = 0
$script:fail = 0

function Call {
  param([string]$Method, [string]$Path, $Body = $null)
  $p = @{ Uri = "$BaseUrl$Path"; Method = $Method; UseBasicParsing = $true }
  if ($null -ne $Body) {
    if ($Body -is [string]) { $json = $Body } else { $json = $Body | ConvertTo-Json -Depth 5 }
    $p.Body = [System.Text.Encoding]::UTF8.GetBytes($json)
    $p.ContentType = "application/json; charset=utf-8"
  }
  $status = 0
  $raw = ""
  try {
    $r = Invoke-WebRequest @p
    $status = [int]$r.StatusCode
    $raw = [string]$r.Content
  } catch {
    if ($_.Exception.Response) {
      $status = [int]$_.Exception.Response.StatusCode
      if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
        $raw = [string]$_.ErrorDetails.Message
      } else {
        try {
          $sr = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
          $raw = $sr.ReadToEnd()
        } catch { }
      }
    } else {
      $status = -1
      $raw = $_.Exception.Message
    }
  }
  $obj = $null
  try { if ($raw) { $obj = $raw | ConvertFrom-Json } } catch { }
  [pscustomobject]@{ Status = $status; Raw = $raw; Json = $obj }
}

function Check {
  param([string]$Name, [bool]$Ok, [string]$Detail = "")
  if ($Ok) {
    $script:pass++
    Write-Host "  PASS  $Name" -ForegroundColor Green
  } else {
    $script:fail++
    Write-Host "  FAIL  $Name" -ForegroundColor Red
    if ($Detail) { Write-Host "        $Detail" -ForegroundColor Yellow }
  }
}

function Detail($r) { "HTTP $($r.Status) -> $($r.Raw)" }
function Section($t) { Write-Host ""; Write-Host "== $t ==" -ForegroundColor Cyan }

$t = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$zero = "000000000000000000000000"

Section "0. Serveur"
$r = Call GET "/"
Check "Le serveur répond sur $BaseUrl" ($r.Status -eq 200) (Detail $r)
if ($r.Status -ne 200) {
  Write-Host "Serveur injoignable. Lancez 'npm run start:dev' dans un autre terminal." -ForegroundColor Red
  exit 1
}

Section "1. Départements"
$deptName = "CLI-Dept-$t"
$r = Call POST "/departments" @{ nom = $deptName; responsable = "Sara Ben Ali" }
Check "Créer (201)" ($r.Status -eq 201) (Detail $r)
$deptId = $r.Json.id
Check "id de 24 caractères" ($deptId -match '^[0-9a-f]{24}$') "id = '$deptId'"

$r = Call POST "/departments" @{ nom = $deptName; responsable = "Autre" }
Check "Doublon de nom (409)" ($r.Status -eq 409) (Detail $r)
$r = Call POST "/departments" "{}"
Check "Corps vide (400)" ($r.Status -eq 400) (Detail $r)
$r = Call GET "/departments"
Check "Lister (200)" ($r.Status -eq 200) (Detail $r)
Check "La liste contient le département" ($r.Raw -match $deptId) "id $deptId absent de la liste"
$r = Call GET "/departments/$deptId"
Check "Lire un département (200)" ($r.Status -eq 200 -and $r.Json.nom -eq $deptName) (Detail $r)
$r = Call PATCH "/departments/$deptId" @{ responsable = "Ahmed Trabelsi" }
Check "Modifier (200)" ($r.Status -eq 200 -and $r.Json.responsable -eq "Ahmed Trabelsi") (Detail $r)

Section "2. Postes"
$posName = "CLI-Poste-$t"
$r = Call POST "/positions" @{ intitule = $posName; salaireBase = 2500 }
Check "Créer (201)" ($r.Status -eq 201) (Detail $r)
$posId = $r.Json.id
Check "id de 24 caractères" ($posId -match '^[0-9a-f]{24}$') "id = '$posId'"

$r = Call POST "/positions" @{ intitule = $posName; salaireBase = 1000 }
Check "Doublon d'intitulé (409)" ($r.Status -eq 409) (Detail $r)
$r = Call POST "/positions" @{ intitule = "Négatif"; salaireBase = -5 }
Check "Salaire négatif (400)" ($r.Status -eq 400) (Detail $r)
$r = Call POST "/positions" "{}"
Check "Corps vide (400)" ($r.Status -eq 400) (Detail $r)
$r = Call GET "/positions"
Check "Lister (200)" ($r.Status -eq 200) (Detail $r)
$r = Call GET "/positions/$posId"
Check "Lire un poste (200)" ($r.Status -eq 200 -and $r.Json.salaireBase -eq 2500) (Detail $r)
$r = Call PATCH "/positions/$posId" @{ salaireBase = 2800 }
Check "Modifier (200)" ($r.Status -eq 200 -and $r.Json.salaireBase -eq 2800) (Detail $r)

Section "3. Employés"
$mat = "CLI$t"
$mail = "cli.$t@exemple.tn"
$body = @{
  matricule = $mat; nom = "  Ben Salah  "; prenom = "Amine"; email = "  CLI.$t@Exemple.TN ";
  telephone = "+216 20 123 456"; dateEmbauche = "2024-03-15"; departmentId = $deptId; positionId = $posId
}
Write-Host "  (ids envoyés : departmentId=$deptId positionId=$posId)" -ForegroundColor DarkGray
$r = Call POST "/employees" $body
Check "Créer (201)" ($r.Status -eq 201) (Detail $r)
$empId = $r.Json.id
if ($r.Status -eq 201) {
  Check "nom nettoyé (trim)" ($r.Json.nom -ceq "Ben Salah") "nom = '$($r.Json.nom)'"
  Check "e-mail en minuscules" ($r.Json.email -ceq $mail) "email = '$($r.Json.email)'"
  Check "département imbriqué" ($r.Json.department.id -eq $deptId) (Detail $r)
  Check "poste imbriqué" ($r.Json.position.id -eq $posId) (Detail $r)
}

$dup = @{ matricule = $mat; nom = "T"; prenom = "T"; email = "autre.$mail"; telephone = "20123456"; dateEmbauche = "2024-01-01"; departmentId = $deptId; positionId = $posId }
$r = Call POST "/employees" $dup
Check "Doublon de matricule (409)" ($r.Status -eq 409 -and $r.Raw -match "matricule") (Detail $r)

$dup = @{ matricule = "AUTRE-$mat"; nom = "T"; prenom = "T"; email = $mail; telephone = "20123456"; dateEmbauche = "2024-01-01"; departmentId = $deptId; positionId = $posId }
$r = Call POST "/employees" $dup
Check "Doublon d'e-mail (409)" ($r.Status -eq 409 -and $r.Raw -match "e-mail") (Detail $r)

$bad = @{ matricule = "X-$mat"; nom = "T"; prenom = "T"; email = "x.$mail"; telephone = "20123456"; dateEmbauche = "2024-01-01"; departmentId = $zero; positionId = $posId }
$r = Call POST "/employees" $bad
Check "Département inexistant (400)" ($r.Status -eq 400 -and $r.Raw -match "introuvable") (Detail $r)

$bad = @{ matricule = "Y-$mat"; nom = "T"; prenom = "T"; email = "y.$mail"; telephone = "20123456"; dateEmbauche = "2024-01-01"; departmentId = $deptId; positionId = $zero }
$r = Call POST "/employees" $bad
Check "Poste inexistant (400)" ($r.Status -eq 400 -and $r.Raw -match "introuvable") (Detail $r)

$bad = @{ matricule = "Z-$mat"; nom = "T"; prenom = "T"; email = "z.$mail"; telephone = "abc"; dateEmbauche = "2024-01-01"; departmentId = $deptId; positionId = $posId }
$r = Call POST "/employees" $bad
Check "Téléphone invalide (400)" ($r.Status -eq 400 -and $r.Raw -match "telephone invalide") (Detail $r)

$r = Call POST "/employees" '{"email":"pas-un-email"}'
Check "E-mail invalide, corps incomplet (400)" ($r.Status -eq 400) (Detail $r)

$r = Call GET "/employees"
Check "Lister (200)" ($r.Status -eq 200) (Detail $r)
Check "La liste contient l'employé" ($r.Raw -match $empId) "id $empId absent de la liste"
$r = Call GET "/employees/$empId"
Check "Lire un employé (200, relations incluses)" ($r.Status -eq 200 -and $null -ne $r.Json.department -and $null -ne $r.Json.position) (Detail $r)
$r = Call PATCH "/employees/$empId" @{ telephone = "29999999"; dateEmbauche = "2025-02-01" }
Check "Modifier (200)" ($r.Status -eq 200 -and $r.Json.telephone -eq "29999999" -and $r.Raw -match "2025-02-01") (Detail $r)
$r = Call PATCH "/employees/$empId" @{ departmentId = $zero }
Check "Modifier avec un département inexistant (400)" ($r.Status -eq 400) (Detail $r)
$r = Call GET "/employees/abc"
Check "Identifiant invalide (400)" ($r.Status -eq 400) (Detail $r)
$r = Call GET "/employees/$zero"
Check "Identifiant inconnu (404)" ($r.Status -eq 404) (Detail $r)

Section "4. Protection de suppression"
$r = Call DELETE "/departments/$deptId"
Check "Supprimer le département avec employé (400)" ($r.Status -eq 400 -and $r.Raw -match "Impossible de supprimer") (Detail $r)
$r = Call DELETE "/positions/$posId"
Check "Supprimer le poste avec employé (400)" ($r.Status -eq 400 -and $r.Raw -match "Impossible de supprimer") (Detail $r)

Section "5. Nettoyage"
$r = Call DELETE "/employees/$empId"
Check "Supprimer l'employé (200)" ($r.Status -eq 200) (Detail $r)
$r = Call GET "/employees/$empId"
Check "Relire l'employé supprimé (404)" ($r.Status -eq 404) (Detail $r)
$r = Call DELETE "/positions/$posId"
Check "Supprimer le poste (200)" ($r.Status -eq 200) (Detail $r)
$r = Call DELETE "/departments/$deptId"
Check "Supprimer le département (200)" ($r.Status -eq 200) (Detail $r)

Write-Host ""
Write-Host "Résultat : $script:pass réussis, $script:fail échoués" -ForegroundColor Cyan
if ($script:fail -eq 0) {
  Write-Host "Tout passe : le code de l'API est correct." -ForegroundColor Green
  exit 0
} else {
  Write-Host "Voir les lignes FAIL ci-dessus (code HTTP et réponse du serveur)." -ForegroundColor Red
  exit 1
}
