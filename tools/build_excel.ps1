$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$data = Get-Content -Raw -LiteralPath (Join-Path $root 'docs/results.json') | ConvertFrom-Json
$workbookPath = Join-Path $root 'docs/phishing-checker-results.xlsx'
$previewPath = Join-Path $root 'docs/screenshots/excel-chart.png'
$dateValue = [datetime]::ParseExact($data.date, 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture).ToOADate()
$ink = 5258019
$blue = 8874803
$pale = 16117489
$amber = 13431295
$sourceUrl = 'https://github.com/ayimstewart/phishing-checker/blob/main/docs/results.json'

function Format-Sheet($sheet, $title, $lastColumn) {
    $sheet.Range("A1:${lastColumn}32").Font.Name = 'Aptos'
    $sheet.Range("A1:${lastColumn}32").Font.Size = 10
    $sheet.Range("A1:${lastColumn}32").VerticalAlignment = -4108
    $sheet.Columns.Item('A').ColumnWidth = 2
    $sheet.Range('B2').Value2 = $title
    $sheet.Range('B2').Font.Size = 14
    $sheet.Range('B2').Font.Bold = $true
    $sheet.Range('B2').Font.Color = $ink
    $border = $sheet.Range("B2:${lastColumn}2").Borders.Item(9)
    $border.LineStyle = 1
    $border.Color = $blue
    $sheet.Range('B3').Value2 = $sheet.Name
    $sheet.Activate()
    $sheet.Application.ActiveWindow.DisplayGridlines = $false
}

function Write-Row($sheet, $row, $values) {
    for ($index = 0; $index -lt $values.Count; $index++) {
        $cell = $sheet.Cells.Item($row, ($index + 2))
        $value = $values[$index]
        if ($value -is [double]) {
            $cell.Formula = $value.ToString([Globalization.CultureInfo]::InvariantCulture)
        } elseif ($null -ne $value) {
            $cell.Value2 = $value
        }
    }
}

$excel = New-Object -ComObject Excel.Application
$book = $null
try {
    if ($excel.Workbooks.Count -ne 0) { throw 'Expected an isolated Excel session.' }
    $excel.DisplayAlerts = $false
    $book = $excel.Workbooks.Add(-4167)
    $overview = $book.Worksheets.Item(1)
    $overview.Name = 'Overview'
    $lab = $book.Worksheets.Add([Type]::Missing, $overview)
    $lab.Name = 'Lab tests'
    $public = $book.Worksheets.Add([Type]::Missing, $lab)
    $public.Name = 'Public pages'

    Format-Sheet $lab 'Controlled browser submissions' 'G'
    $lab.Columns.Item('B').ColumnWidth = 36
    $lab.Columns.Item('C:G').ColumnWidth = 15
    [void]$lab.Hyperlinks.Add($lab.Range('B5'), $sourceUrl, '', '', 'Recorded browser results')
    Write-Row $lab 7 @('Scenario', 'Group', 'Expected', 'Observed', 'POST requests', 'Result')
    $index = 8
    foreach ($test in $data.lab) {
        $group = switch -Regex ($test.case) {
            'Normal' { 'Normal path'; break }
            'destination' { 'Destination'; break }
            default { 'Redirect' }
        }
        Write-Row $lab $index @($test.case, $group, $test.expected, $test.observed, [double]$test.posts, $(if ($test.passed) { 'Pass' } else { 'Fail' }))
        $index++
    }
    $table = $lab.ListObjects.Add(1, $lab.Range("B7:G$($index - 1)"), [Type]::Missing, 1)
    $table.Name = 'LabResults'
    $table.TableStyle = 'TableStyleLight9'

    Format-Sheet $public 'Read-only observations of public sign-in pages' 'H'
    $public.Columns.Item('B').ColumnWidth = 18
    $public.Columns.Item('C').ColumnWidth = 15
    $public.Columns.Item('D:F').ColumnWidth = 15
    $public.Columns.Item('G').ColumnWidth = 32
    $public.Columns.Item('H').ColumnWidth = 24
    $public.Range('B5').Value2 = 'The browser issued no login submissions during these visits.'
    Write-Row $public 7 @('Site', 'Visit result', 'HTTP status', 'Password forms', 'Rule matches', 'Destination origins', 'Source page')
    $index = 8
    foreach ($site in $data.publicPages) {
        $status = if ($null -ne $site.status) { [double]$site.status }
        $row = @($site.site, 'Unavailable', $status, $null, $null, $null, $null)
        if ($site.observed) {
            $origins = @($site.forms | ForEach-Object {
                $_.destinationOrigins
            } | Select-Object -Unique)
            $row[1] = 'Inspected'
            $row[3] = [double]$site.forms.Count
            $row[4] = [double](($site.forms | ForEach-Object { $_.warnings.Count } | Measure-Object -Sum).Sum)
            $row[5] = $origins -join ', '
        }
        Write-Row $public $index $row
        [void]$public.Hyperlinks.Add($public.Range("H$index"), $site.url, '', '', 'Public sign-in page')
        $index++
    }
    $table = $public.ListObjects.Add(1, $public.Range("B7:H$($index - 1)"), [Type]::Missing, 1)
    $table.Name = 'PublicPages'
    $table.TableStyle = 'TableStyleLight9'

    Format-Sheet $overview 'Phishing Form Checker test results' 'K'
    $overview.Columns.Item('B').ColumnWidth = 23
    $overview.Columns.Item('C').ColumnWidth = 19
    $overview.Columns.Item('D').ColumnWidth = 16
    $overview.Columns.Item('E').ColumnWidth = 3
    $overview.Columns.Item('F:K').ColumnWidth = 11
    Write-Row $overview 5 @('Observation date', $dateValue)
    $overview.Range('C5').NumberFormat = 'mmm d, yyyy'
    Write-Row $overview 6 @('Lab filter', 'All cases')
    $filter = $overview.Range('C6')
    $filter.Validation.Add(3, 1, 1, 'All cases,Normal path,Destination,Redirect')
    $filter.Validation.InCellDropdown = $true
    $filter.Validation.ShowError = $true
    $filter.Interior.Color = $amber
    $filter.HorizontalAlignment = -4108
    Write-Row $overview 8 @('Controlled lab outcome', 'Cases', 'POST requests')
    Write-Row $overview 9 @('Blocked')
    Write-Row $overview 10 @('Allowed')
    foreach ($row in @(9, 10)) {
        $overview.Range("C$row").Formula = ('=IF($C$6="All cases",COUNTIFS(LabResults[Observed],$B{0}),COUNTIFS(LabResults[Observed],$B{0},LabResults[Group],$C$6))' -f $row)
        $overview.Range("D$row").Formula = ('=IF($C$6="All cases",SUMIFS(LabResults[POST requests],LabResults[Observed],$B{0}),SUMIFS(LabResults[POST requests],LabResults[Observed],$B{0},LabResults[Group],$C$6))' -f $row)
    }
    Write-Row $overview 13 @('All checks passed')
    $overview.Range('C13').Formula = '=COUNTIFS(LabResults[Result],"Pass")&" / "&COUNTA(LabResults[Scenario])'
    Write-Row $overview 15 @('Public observations', 'Count')
    Write-Row $overview 16 @('Pages inspected')
    Write-Row $overview 17 @('Password forms')
    Write-Row $overview 18 @('Rule matches')
    Write-Row $overview 19 @('Pages unavailable')
    $overview.Range('C16').Formula = '=COUNTIFS(PublicPages[Visit result],"Inspected")'
    $overview.Range('C17').Formula = '=SUM(PublicPages[Password forms])'
    $overview.Range('C18').Formula = '=SUM(PublicPages[Rule matches])'
    $overview.Range('C19').Formula = '=COUNTIFS(PublicPages[Visit result],"Unavailable")'
    foreach ($header in @('B8:D8', 'B15:C15')) {
        $overview.Range($header).Interior.Color = $pale
        $overview.Range($header).Font.Bold = $true
    }
    $overview.Range('B21').Value2 = 'Change the Lab filter to update the chart.'
    $overview.Range('B21').Font.Italic = $true

    $chartBox = $overview.Range('F5:K20')
    $chart = $overview.ChartObjects().Add($chartBox.Left, $chartBox.Top, $chartBox.Width, $chartBox.Height).Chart
    $chart.ChartType = 51
    $series = $chart.SeriesCollection().NewSeries()
    $series.Formula = '=SERIES(Overview!$C$8,Overview!$B$9:$B$10,Overview!$C$9:$C$10,1)'
    $series.Format.Fill.ForeColor.RGB = $blue
    $series.Points(1).Format.Fill.ForeColor.RGB = $ink
    $series.ApplyDataLabels(2)
    $series.DataLabels().Font.Name = 'Aptos'
    $series.DataLabels().Font.Size = 10
    $series.DataLabels().Position = 2
    $chart.HasTitle = $true
    $chart.ChartTitle.Text = 'Controlled lab outcomes'
    $chart.ChartTitle.Font.Name = 'Aptos'
    $chart.ChartTitle.Font.Size = 12
    $chart.HasLegend = $false
    $chart.Axes(1).HasMajorGridlines = $false
    $chart.Axes(2).MinimumScale = 0
    $chart.Axes(2).MajorUnit = 1
    $chart.ChartArea.Format.Line.Visible = 0

    $overview.Activate()
    $overview.Range('B2').Select()
    $excel.CalculateFull()
    if ($overview.Range('C9').Value2 + $overview.Range('C10').Value2 -ne $data.lab.Count) {
        throw 'The chart totals do not match the observed lab rows.'
    }
    if (!$chart.Export($previewPath, 'PNG', $false)) { throw 'Excel could not export the chart preview.' }
    $book.SaveAs($workbookPath, 51)
    Write-Output $workbookPath
} finally {
    if ($null -ne $book) { $book.Close($false) }
    if ($excel.Workbooks.Count -eq 0) { $excel.Quit() }
    [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
}
