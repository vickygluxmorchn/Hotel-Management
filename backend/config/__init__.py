# Use PyMySQL as a drop-in MySQL driver (works on Windows/macOS/Linux without build tools).
import pymysql

pymysql.install_as_MySQLdb()
pymysql.version_info = (2, 2, 1, "final", 0)
